import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { TeamInfo } from '../../hooks/useTeamDirectory'
import { useFollowedTeams } from '../../lib/follow'
import type { Scope } from '../../lib/filters'
import { useLeague } from '../../lib/league'

interface Props {
  scope: Scope
  onScope: (s: Scope) => void
  dir: Map<string, TeamInfo>
}

const CONF_LOGO = {
  AFC: 'https://a.espncdn.com/i/teamlogos/nfl/500/afc.png',
  NFC: 'https://a.espncdn.com/i/teamlogos/nfl/500/nfc.png',
} as const

const DIR_ORDER: Record<string, number> = { East: 0, West: 1, North: 2, South: 3 }

function compareDivision(a: string, b: string): number {
  const [confA = '', dirA = ''] = a.split(' ')
  const [confB = '', dirB = ''] = b.split(' ')
  if (confA !== confB) return confA.localeCompare(confB)
  return (DIR_ORDER[dirA] ?? 9) - (DIR_ORDER[dirB] ?? 9)
}

const same = (a: Scope, b: Scope) => JSON.stringify(a) === JSON.stringify(b)

function RailItem({
  s,
  active,
  title,
  onScope,
  children,
}: {
  s: Scope
  active: boolean
  title?: string
  onScope: (s: Scope) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={`rail-item ${active ? 'on' : ''}`}
      aria-pressed={active}
      title={title}
      onClick={() => onScope(s)}
    >
      {children}
    </button>
  )
}

export default function LeftRail({ scope, onScope, dir }: Props) {
  const { isCfb } = useLeague()
  const { ids } = useFollowedTeams()
  const divTeams = new Map<string, TeamInfo[]>()
  const confTeams = new Map<string, TeamInfo[]>()
  for (const t of dir.values()) {
    divTeams.set(t.division, [...(divTeams.get(t.division) ?? []), t])
    confTeams.set(t.conf, [...(confTeams.get(t.conf) ?? []), t])
  }
  const divisions = [...divTeams.keys()].sort(compareDivision)
  const cfbConfs = [...confTeams.keys()]
  for (const list of divTeams.values()) {
    list.sort((a, b) => b.row.wins - a.row.wins || a.team.abbr.localeCompare(b.team.abbr))
  }
  for (const list of confTeams.values()) {
    list.sort((a, b) => b.row.wins - a.row.wins || a.team.abbr.localeCompare(b.team.abbr))
  }

  const isOn = (s: Scope) => same(scope, s)

  return (
    <aside className="rail left" aria-label="Filters">
      <h3 className="rail-h">My Teams</h3>
      <RailItem s={{ kind: 'mine' }} active={isOn({ kind: 'mine' })} onScope={onScope}>
        <span>★ My games</span>
        {ids.length > 0 && <span className="rail-count">{ids.length}</span>}
      </RailItem>
      {ids.length === 0 && <p className="hint">Tap ☆ on any team to pin it here.</p>}
      {ids.map((id) => {
        const t = dir.get(id)
        const s: Scope = { kind: 'team', teamId: id }
        return t && (
          <div className="rail-team" key={id}>
            <RailItem s={s} active={isOn(s)} onScope={onScope}>
              <img src={t.team.logo} alt="" width={18} height={18} /> {t.team.name}
            </RailItem>
            <Link to={`/team/${id}`} className="rail-go" aria-label={`${t.team.name} team page`}>›</Link>
          </div>
        )
      })}

      <h3 className="rail-h">Browse</h3>
      <RailItem s={{ kind: 'all' }} active={isOn({ kind: 'all' })} onScope={onScope}>All games</RailItem>
      <RailItem s={{ kind: 'prime' }} active={isOn({ kind: 'prime' })} onScope={onScope}>Prime Time</RailItem>
      <Link className="rail-item" to={isCfb ? '/standings' : '/standings?view=playoff'}>
        {isCfb ? 'CFP Top 25 ›' : 'Playoff picture ›'}
      </Link>

      {isCfb ? (
        <>
          <h3 className="rail-h">Conferences</h3>
          {cfbConfs.map((cName) => {
            const s: Scope = { kind: 'conf', conf: cName }
            const teams = confTeams.get(cName) ?? []
            const active = isOn(s)
            return (
              <RailItem
                key={cName}
                s={s}
                active={active}
                title={`Filter slate to ${cName} games`}
                onScope={onScope}
              >
                <span className="rail-div-name">{cName}</span>
                {active ? (
                  <span className="rail-active-pill">Active</span>
                ) : (
                  <span className="rail-div-logos" aria-hidden="true">
                    {teams.slice(0, 3).map((t) => (
                      <img key={t.team.id} src={t.team.logo} alt="" width={16} height={16} />
                    ))}
                  </span>
                )}
              </RailItem>
            )
          })}
        </>
      ) : (
        <>
          <h3 className="rail-h">Conference</h3>
          <RailItem
            s={{ kind: 'conf', conf: 'AFC' }}
            active={isOn({ kind: 'conf', conf: 'AFC' })}
            title="Filter slate to games featuring AFC teams"
            onScope={onScope}
          >
            <img src={CONF_LOGO.AFC} alt="" width={18} height={18} className="rail-conf-logo" />
            <span>AFC</span>
            {isOn({ kind: 'conf', conf: 'AFC' }) && <span className="rail-active-pill">Active</span>}
          </RailItem>
          <RailItem
            s={{ kind: 'conf', conf: 'NFC' }}
            active={isOn({ kind: 'conf', conf: 'NFC' })}
            title="Filter slate to games featuring NFC teams"
            onScope={onScope}
          >
            <img src={CONF_LOGO.NFC} alt="" width={18} height={18} className="rail-conf-logo" />
            <span>NFC</span>
            {isOn({ kind: 'conf', conf: 'NFC' }) && <span className="rail-active-pill">Active</span>}
          </RailItem>

          <h3 className="rail-h">Divisions</h3>
          {divisions.map((d, idx) => {
            const s: Scope = { kind: 'div', division: d }
            const teams = divTeams.get(d) ?? []
            const prevConf = idx > 0 ? divisions[idx - 1].split(' ')[0] : null
            const curConf = d.split(' ')[0]
            const active = isOn(s)
            return (
              <div key={d} className={prevConf && prevConf !== curConf ? 'rail-div-sep' : undefined}>
                <RailItem
                  s={s}
                  active={active}
                  title={`Filter slate to ${d} matchups (${teams.map((t) => t.team.abbr).join(', ')})`}
                  onScope={onScope}
                >
                  <span className="rail-div-name">{d}</span>
                  <span className="rail-div-logos" aria-hidden="true">
                    {teams.map((t) => (
                      <img
                        key={t.team.id}
                        src={t.team.logo}
                        alt=""
                        title={t.team.name}
                        width={16}
                        height={16}
                      />
                    ))}
                  </span>
                </RailItem>
              </div>
            )
          })}
        </>
      )}
    </aside>
  )
}
