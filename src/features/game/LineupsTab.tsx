import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchTeamDepthChart, type GameDetail, type LineupStarter, type PreviewInjury, type TeamLineup } from '../../api'
import { readableColor } from '../../lib/color'
import { useLeague } from '../../lib/league'
import Avatar from './Avatar'

type Unit = 'offense' | 'defense' | 'special'

const CURRENT_YEAR = new Date().getFullYear()
const OLINE_SLOTS = new Set(['LT', 'LG', 'C', 'RG', 'RT', 'OT', 'G', 'OL'])
const FRONT7_SLOTS = new Set(['LDE', 'RDE', 'DE', 'NT', 'DT', 'LDT', 'RDT', 'DL', 'WLB', 'SLB', 'MLB', 'LILB', 'RILB', 'OLB', 'ILB', 'LB'])

function shortInjuryStatus(status: string): { text: string; tone: 'out' | 'doubt' | 'quest' } {
  const s = status.toLowerCase()
  if (s.includes('out') || s.includes('ir')) return { text: 'OUT', tone: 'out' }
  if (s.includes('doubt')) return { text: 'DOUBT', tone: 'doubt' }
  return { text: 'QUEST', tone: 'quest' }
}

function StarterRow({
  p,
  color,
  injury,
}: {
  p: LineupStarter
  color: string
  injury?: PreviewInjury
}) {
  const badge = injury ? shortInjuryStatus(injury.status) : null
  return (
    <Link to={`/player/${p.id}`} className={`lu-row ${badge ? `lu-row-${badge.tone}` : ''}`}>
      <span className="lu-slot">{p.slot}</span>
      <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={color} />
      <div className="lu-who">
        <div className="lu-name-line">
          <b>{p.name}</b>
          {p.jersey && <span className="lu-num num">#{p.jersey}</span>}
          {badge && (
            <span className={`pv-inj-tag ${badge.tone}`} title={`${injury?.status}${injury?.detail ? ` · ${injury.detail}` : ''}`}>
              {badge.text}
            </span>
          )}
        </div>
        <small>
          {p.label}
          {p.backupName && (
            <span className="lu-bak"> · Backup: {p.backupName}</span>
          )}
        </small>
      </div>
    </Link>
  )
}

function TeamLineupColumn({
  teamName,
  teamAbbr,
  logo,
  color,
  lineup,
  unit,
  injuries,
  loading,
}: {
  teamName: string
  teamAbbr: string
  logo: string
  color: string
  lineup?: TeamLineup
  unit: Unit
  injuries: PreviewInjury[]
  loading: boolean
}) {
  const injById = useMemo(() => {
    const m = new Map<string, PreviewInjury>()
    for (const x of injuries) {
      if (x.id) m.set(x.id, x)
    }
    return m
  }, [injuries])

  const schemeName =
    unit === 'offense'
      ? lineup?.offenseName ?? 'Projected Offense'
      : unit === 'defense'
        ? lineup?.defenseName ?? 'Projected Defense'
        : 'Special Teams'

  const list = useMemo(
    () =>
      unit === 'offense'
        ? lineup?.offense ?? []
        : unit === 'defense'
          ? lineup?.defense ?? []
          : lineup?.special ?? [],
    [lineup, unit],
  )

  // Group into clear football sub-units for rapid scanning
  const sections: { title: string; items: LineupStarter[] }[] = useMemo(() => {
    if (unit === 'offense') {
      const skill = list.filter((p) => !OLINE_SLOTS.has(p.slot.toUpperCase()))
      const oline = list.filter((p) => OLINE_SLOTS.has(p.slot.toUpperCase()))
      return [
        ...(skill.length > 0 ? [{ title: 'Skill Positions', items: skill }] : []),
        ...(oline.length > 0 ? [{ title: 'Offensive Line', items: oline }] : []),
      ]
    }
    if (unit === 'defense') {
      const front = list.filter((p) => FRONT7_SLOTS.has(p.slot.toUpperCase()))
      const sec = list.filter((p) => !FRONT7_SLOTS.has(p.slot.toUpperCase()))
      return [
        ...(front.length > 0 ? [{ title: 'Front Seven', items: front }] : []),
        ...(sec.length > 0 ? [{ title: 'Secondary', items: sec }] : []),
      ]
    }
    return list.length > 0 ? [{ title: 'Specialists', items: list }] : []
  }, [list, unit])

  return (
    <section
      className="card lu-team-card"
      style={{ borderTop: `3px solid ${color}` }}
    >
      <div className="lu-team-head">
        <img src={logo} alt="" width={28} height={28} />
        <div>
          <h3>{teamName}</h3>
          <small>{schemeName} · {list.length} projected</small>
        </div>
        <span className="lu-abbr-pill" style={{ borderColor: `${color}55`, color }}>{teamAbbr}</span>
      </div>

      {loading && <p className="hint">Loading official depth chart…</p>}
      {!loading && sections.length === 0 && (
        <p className="hint">Depth chart not published yet for this unit.</p>
      )}

      {sections.map((sec) => (
        <div key={sec.title} className="lu-sec">
          <span className="lu-sec-lbl">{sec.title}</span>
          <div className="lu-list">
            {sec.items.map((p) => (
              <StarterRow key={`${p.slot}-${p.id}`} p={p} color={color} injury={injById.get(p.id)} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

export default function LineupsTab({ d }: { d: GameDetail }) {
  const { league } = useLeague()
  const [unit, setUnit] = useState<Unit>('offense')
  const { game, preview } = d
  const seasonYear = preview?.seasonYear ?? CURRENT_YEAR
  const awayColor = readableColor(game.away.team.color)
  const homeColor = readableColor(game.home.team.color)

  const awayQ = useQuery({
    queryKey: ['depthchart', league, game.away.team.id, seasonYear],
    queryFn: () => fetchTeamDepthChart(game.away.team.id, seasonYear, league),
    staleTime: 600_000,
  })
  const homeQ = useQuery({
    queryKey: ['depthchart', league, game.home.team.id, seasonYear],
    queryFn: () => fetchTeamDepthChart(game.home.team.id, seasonYear, league),
    staleTime: 600_000,
  })

  return (
    <div className="lu-wrap">
      <div className="lu-toolbar">
        <div>
          <span className="pv-eyebrow">OFFICIAL DEPTH CHARTS</span>
          <p className="lu-sub">Projected starters based on each team&apos;s latest ESPN depth chart, cross-checked with the injury report.</p>
        </div>
        <div className="seg lu-seg" role="group" aria-label="Lineup unit">
          <button type="button" className={unit === 'offense' ? 'on' : ''} onClick={() => setUnit('offense')}>
            Offense (11)
          </button>
          <button type="button" className={unit === 'defense' ? 'on' : ''} onClick={() => setUnit('defense')}>
            Defense (11)
          </button>
          <button type="button" className={unit === 'special' ? 'on' : ''} onClick={() => setUnit('special')}>
            Special Teams
          </button>
        </div>
      </div>

      <div className="lu-grid">
        <TeamLineupColumn
          teamName={game.away.team.name}
          teamAbbr={game.away.team.abbr}
          logo={game.away.team.logo}
          color={awayColor}
          lineup={awayQ.data}
          unit={unit}
          injuries={preview?.injuries.away ?? []}
          loading={awayQ.isLoading}
        />
        <TeamLineupColumn
          teamName={game.home.team.name}
          teamAbbr={game.home.team.abbr}
          logo={game.home.team.logo}
          color={homeColor}
          lineup={homeQ.data}
          unit={unit}
          injuries={preview?.injuries.home ?? []}
          loading={homeQ.isLoading}
        />
      </div>
    </div>
  )
}
