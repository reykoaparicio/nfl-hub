import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchInjuries, fetchTeamDepthChart, type InjuryItem, type LineupStarter, type Team } from '../../api'
import { useLeague } from '../../lib/league'
import Avatar from '../game/Avatar'

type UnitFilter = 'all' | 'offense' | 'defense' | 'special'

const CURRENT_YEAR = new Date().getFullYear()
const OLINE_SLOTS = new Set(['LT', 'LG', 'C', 'RG', 'RT', 'OT', 'G', 'OL'])
const FRONT7_SLOTS = new Set(['LDE', 'RDE', 'DE', 'NT', 'DT', 'LDT', 'RDT', 'DL', 'WLB', 'SLB', 'MLB', 'LILB', 'RILB', 'OLB', 'ILB', 'LB'])

function injBadge(status: string): { text: string; tone: 'out' | 'doubt' | 'quest' } {
  const s = status.toLowerCase()
  if (s.includes('out') || s.includes('ir')) return { text: 'OUT', tone: 'out' }
  if (s.includes('doubt')) return { text: 'DOUBT', tone: 'doubt' }
  return { text: 'QUEST', tone: 'quest' }
}

function UnitCard({
  title,
  sub,
  color,
  sections,
  injById,
  wide = false,
}: {
  title: string
  sub: string
  color: string
  sections: { label: string; items: LineupStarter[] }[]
  injById: Map<string, InjuryItem>
  wide?: boolean
}) {
  return (
    <section className={`card lu-team-card ${wide ? 'lu-card-wide' : ''}`} style={{ borderTop: `3px solid ${color}` }}>
      <div className="lu-team-head">
        <div>
          <h3>{title}</h3>
          <small>{sub}</small>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="hint">Depth chart not listed yet.</p>
      ) : (
        sections.map((sec) => (
          <div key={sec.label} className="lu-sec">
            <span className="lu-sec-lbl">{sec.label}</span>
            <div className={`lu-list ${wide ? 'lu-list-wide' : ''}`}>
              {sec.items.map((p) => {
                const inj = injById.get(p.id)
                const badge = inj ? injBadge(inj.status) : null
                return (
                  <Link key={`${p.slot}-${p.id}`} to={`/player/${p.id}`} className={`lu-row ${badge ? `lu-row-${badge.tone}` : ''}`}>
                    <span className="lu-slot">{p.slot}</span>
                    <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={color} />
                    <div className="lu-who">
                      <div className="lu-name-line">
                        <b>{p.name}</b>
                        {p.jersey && <span className="lu-num num">#{p.jersey}</span>}
                        {badge && (
                          <span className={`pv-inj-tag ${badge.tone}`} title={`${inj?.status}${inj?.detail ? ` · ${inj.detail}` : ''}`}>
                            {badge.text}
                          </span>
                        )}
                      </div>
                      <small>
                        {p.label}
                        {p.backupName && <span className="lu-bak"> · Backup: {p.backupName}</span>}
                      </small>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        ))
      )}
    </section>
  )
}

export default function DepthChartTab({ team, color }: { team: Team; color: string }) {
  const { league } = useLeague()
  const [unit, setUnit] = useState<UnitFilter>('all')

  const dcQ = useQuery({
    queryKey: ['depthchart', league, team.id, CURRENT_YEAR],
    queryFn: () => fetchTeamDepthChart(team.id, CURRENT_YEAR, league),
    staleTime: 600_000,
  })
  const injQ = useQuery({
    queryKey: ['injuries', league],
    queryFn: () => fetchInjuries(league),
    staleTime: 300_000,
  })

  const injById = useMemo(() => {
    const m = new Map<string, InjuryItem>()
    for (const x of injQ.data ?? []) {
      if (x.teamId === team.id && x.playerId) m.set(x.playerId, x)
    }
    return m
  }, [injQ.data, team.id])

  if (dcQ.isLoading) return <p className="msg">Loading {team.name} depth chart…</p>
  if (!dcQ.data) return <p className="msg">Depth chart unavailable right now.</p>

  const dc = dcQ.data
  const offSections = [
    { label: 'Skill Positions', items: dc.offense.filter((p) => !OLINE_SLOTS.has(p.slot.toUpperCase())) },
    { label: 'Offensive Line', items: dc.offense.filter((p) => OLINE_SLOTS.has(p.slot.toUpperCase())) },
  ].filter((s) => s.items.length > 0)

  const defSections = [
    { label: 'Front Seven', items: dc.defense.filter((p) => FRONT7_SLOTS.has(p.slot.toUpperCase())) },
    { label: 'Secondary', items: dc.defense.filter((p) => !FRONT7_SLOTS.has(p.slot.toUpperCase())) },
  ].filter((s) => s.items.length > 0)

  const stSections = dc.special.length > 0 ? [{ label: 'Specialists', items: dc.special }] : []

  return (
    <div className="lu-wrap">
      <div className="lu-toolbar">
        <div>
          <span className="pv-eyebrow">OFFICIAL STARTING DEPTH CHART</span>
          <p className="lu-sub">
            Projected {team.name} starters cross-checked with the live {league === 'cfb' ? 'FBS' : 'NFL'} injury report.
          </p>
        </div>
        <div className="seg lu-seg" role="group" aria-label="Depth chart unit">
          <button type="button" className={unit === 'all' ? 'on' : ''} onClick={() => setUnit('all')}>All</button>
          <button type="button" className={unit === 'offense' ? 'on' : ''} onClick={() => setUnit('offense')}>Offense</button>
          <button type="button" className={unit === 'defense' ? 'on' : ''} onClick={() => setUnit('defense')}>Defense</button>
          <button type="button" className={unit === 'special' ? 'on' : ''} onClick={() => setUnit('special')}>Special</button>
        </div>
      </div>

      <div className={`lu-grid lu-grid-dc ${unit !== 'all' ? 'lu-grid-single' : ''}`}>
        {(unit === 'all' || unit === 'offense') && (
          <UnitCard
            title={`Offense · ${dc.offenseName}`}
            sub={`${dc.offense.length} projected starters`}
            color={color}
            sections={offSections}
            injById={injById}
          />
        )}
        {(unit === 'all' || unit === 'defense') && (
          <UnitCard
            title={`Defense · ${dc.defenseName}`}
            sub={`${dc.defense.length} projected starters`}
            color={color}
            sections={defSections}
            injById={injById}
          />
        )}
        {(unit === 'all' || unit === 'special') && stSections.length > 0 && (
          <UnitCard
            title="Special Teams"
            sub={`${dc.special.length} projected specialists`}
            color={color}
            sections={stSections}
            injById={injById}
            wide
          />
        )}
      </div>
    </div>
  )
}
