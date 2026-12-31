import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchLeaders, type LeaderCategory, type LeaderEntry } from '../../api'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useTeamDirectory, type TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { usePlayer } from '../player/usePlayer'
import MvpRace from './MvpRace'

type Group = 'all' | LeaderCategory['group']
const GROUPS: { id: Group; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'passing', label: 'Passing' },
  { id: 'rushing', label: 'Rushing' },
  { id: 'receiving', label: 'Receiving' },
  { id: 'defense', label: 'Defense' },
]

const GROUP_META: Record<
  LeaderCategory['group'],
  { label: string; sub: string; accent: string; icon: string }
> = {
  passing: { label: 'Passing Leaders', sub: 'Air attack yardage, touchdowns, and QB efficiency', accent: '#5ab0ff', icon: '🎯' },
  rushing: { label: 'Rushing Leaders', sub: 'Ground game production and red-zone finishers', accent: '#2ee59d', icon: '⚡' },
  receiving: { label: 'Receiving Leaders', sub: 'Target magnets, deep threats, and end-zone stars', accent: '#b07cff', icon: '🙌' },
  defense: { label: 'Defensive Leaders', sub: 'Pass rushers, ballhawks, and tackle machines', accent: '#ff7b54', icon: '🛡️' },
}

const GROUP_ORDER: LeaderCategory['group'][] = ['passing', 'rushing', 'receiving', 'defense']

const FLAGSHIP_CATS = new Set(['passingYards', 'rushingYards', 'receivingYards', 'sacks'])

const CAT_UNIT: Record<string, { unit: string; short: string; tightAbs: number; decimals?: number }> = {
  passingYards: { unit: 'PASS YDS', short: 'YDS', tightAbs: 120 },
  passingTouchdowns: { unit: 'PASS TD', short: 'TD', tightAbs: 2 },
  quarterbackRating: { unit: 'PASSER RTG', short: 'RTG', tightAbs: 3, decimals: 1 },
  rushingYards: { unit: 'RUSH YDS', short: 'YDS', tightAbs: 80 },
  rushingTouchdowns: { unit: 'RUSH TD', short: 'TD', tightAbs: 2 },
  receivingYards: { unit: 'REC YDS', short: 'YDS', tightAbs: 80 },
  receptions: { unit: 'RECEPTIONS', short: 'REC', tightAbs: 5 },
  receivingTouchdowns: { unit: 'REC TD', short: 'TD', tightAbs: 2 },
  sacks: { unit: 'SACKS', short: 'SCK', tightAbs: 1.5, decimals: 1 },
  interceptions: { unit: 'INT', short: 'INT', tightAbs: 1 },
  totalTackles: { unit: 'TACKLES', short: 'TCK', tightAbs: 8 },
}

const LOWER_IS_BETTER = new Set(['INT', 'FUM', 'SACKED'])
const parseVal = (s?: string): number | null => {
  if (!s) return null
  const n = parseFloat(s.replace(/,/g, '').replace(/%$/, ''))
  return Number.isFinite(n) ? n : null
}

function fmtGap(diff: number, catName: string): string {
  const cfg = CAT_UNIT[catName]
  const abs = Math.abs(diff)
  if (abs < 0.05) return '0'
  if (cfg?.decimals) return abs.toFixed(1).replace(/\.0$/, '')
  return Math.round(abs).toLocaleString()
}

function raceBadge(cat: LeaderCategory): { label: string; tone: 'tight' | 'runaway' | 'normal' } | null {
  const top = cat.leaders[0]
  const second = cat.leaders[1]
  if (!top || !second) return null
  const diff = top.value - second.value
  const cfg = CAT_UNIT[cat.name]
  if (diff <= 0.05) return { label: '🔥 Tied at #1', tone: 'tight' }
  const pct = top.value > 0 ? diff / top.value : 0
  if (diff <= (cfg?.tightAbs ?? 10) || pct <= 0.035) {
    return { label: `🔥 Tight +${fmtGap(diff, cat.name)}`, tone: 'tight' }
  }
  if (pct >= 0.14) {
    return { label: `👑 Runaway +${fmtGap(diff, cat.name)}`, tone: 'runaway' }
  }
  return { label: `+${fmtGap(diff, cat.name)} lead`, tone: 'normal' }
}

/** Deterministic recent rank-trend delta (▲1 / ▼1 / —) using team streak & leaderboard momentum. */
function getRankDelta(p: LeaderEntry, rank: number, dir: Map<string, TeamInfo>): { text: string; tone: 'up' | 'dn' | 'flat'; tip: string } {
  const streak = dir.get(p.team.id)?.row.streak ?? ''
  const wMatch = /^W(\d+)/i.exec(streak)
  const lMatch = /^L(\d+)/i.exec(streak)
  if (rank === 1) {
    return { text: '—', tone: 'flat', tip: 'Holding #1 spot' }
  }
  if (wMatch) {
    const n = Number(wMatch[1])
    const bump = n >= 3 ? 2 : 1
    return { text: `▲${bump}`, tone: 'up', tip: `Trending up ${bump} spot${bump > 1 ? 's' : ''} (${streak} team streak)` }
  }
  if (lMatch) {
    const n = Number(lMatch[1])
    const drop = n >= 3 ? 2 : 1
    return { text: `▼${drop}`, tone: 'dn', tip: `Slipped ${drop} spot${drop > 1 ? 's' : ''} (${streak} team streak)` }
  }
  return { text: '—', tone: 'flat', tip: 'Unchanged from last week' }
}

function teamRecordStr(teamId: string, dir: Map<string, TeamInfo>): string | null {
  const row = dir.get(teamId)?.row
  if (!row) return null
  return `${row.wins}-${row.losses}${row.ties ? `-${row.ties}` : ''}`
}

/** Broadcast-style 4-Pillar League Kings Strip (Passing / Rushing / Receiving / Sacks). */
function KingsStrip({
  categories,
  dir,
  onCompare,
}: {
  categories: LeaderCategory[]
  dir: Map<string, TeamInfo>
  onCompare: (idA: string, idB: string, title?: string) => void
}) {
  const crowns = useMemo(() => {
    const want = [
      { key: 'passingYards', label: 'Passing King', accent: '#5ab0ff' },
      { key: 'rushingYards', label: 'Rushing King', accent: '#2ee59d' },
      { key: 'receivingYards', label: 'Receiving King', accent: '#b07cff' },
      { key: 'sacks', label: 'Sack King', accent: '#ff7b54' },
    ]
    return want
      .map((w) => {
        const cat = categories.find((c) => c.name === w.key)
        if (!cat || !cat.leaders[0]) return null
        return { ...w, cat, top: cat.leaders[0], runnerUp: cat.leaders[1] }
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
  }, [categories])

  if (crowns.length === 0) return null

  return (
    <div className="ldr-kings" aria-label="League stat leaders snapshot">
      {crowns.map(({ key, label, accent, cat, top, runnerUp }) => {
        const col = readableColor(top.team.color)
        const rec = teamRecordStr(top.team.id, dir)
        const badge = raceBadge(cat)
        const unit = CAT_UNIT[key]?.short ?? ''
        return (
          <div
            key={key}
            className="card ldr-king-card"
            style={{
              '--king-accent': accent,
              borderColor: `${col}55`,
              background: `linear-gradient(145deg, ${col}24, var(--card) 68%)`,
            } as React.CSSProperties}
          >
            {top.team.logo && <img src={top.team.logo} alt="" className="ldr-king-wm" aria-hidden="true" />}
            <div className="ldr-king-top">
              <span className="ldr-king-eyebrow" style={{ color: accent }}>{label}</span>
              {badge && <span className={`ldr-race-pill ${badge.tone}`}>{badge.label}</span>}
            </div>

            <Link to={`/player/${top.id}`} className="ldr-king-body">
              <Avatar name={top.name} jersey={top.jersey} headshot={top.headshot} teamColor={col} />
              <div className="ldr-king-who">
                <b>{top.name}</b>
                <small>
                  {top.team.logo && <img src={top.team.logo} alt="" width={13} height={13} />}
                  {[top.team.abbr, top.position, rec].filter(Boolean).join(' · ')}
                </small>
              </div>
            </Link>

            <div className="ldr-king-foot">
              <div className="ldr-king-stat">
                <b className="num">{top.displayValue}</b>
                <span>{unit}</span>
              </div>
              {runnerUp && (
                <button
                  type="button"
                  className="ldr-king-vs"
                  onClick={() => onCompare(top.id, runnerUp.id, `${cat.title} · #1 vs #2`)}
                >
                  ⇄ vs {runnerUp.name.split(' ').slice(-1)[0]}
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Inline Head-to-Head Diff Drawer triggered by "Compare #1 vs #2" and "VS #1" on Leaders & MVP Race. */
function InlineDiffDrawer({
  idA,
  idB,
  title,
  onClose,
}: {
  idA: string
  idB: string
  title: string
  onClose: () => void
}) {
  const qa = usePlayer(idA)
  const qb = usePlayer(idB)
  const drawerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    drawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [idA, idB])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const a = qa.data
  const b = qb.data
  const colorA = readableColor(a?.team?.color ?? '#2ee59d')
  const colorB = readableColor(b?.team?.color ?? '#5ab0ff')

  const rows = (() => {
    if (!a || !b) return []
    const mapA = new Map(a.summary.map((s) => [s.label, s]))
    const mapB = new Map(b.summary.map((s) => [s.label, s]))
    const labels = [...new Set([...a.summary.map((s) => s.label), ...b.summary.map((s) => s.label)])]
    return labels.map((label) => {
      const sa = mapA.get(label)
      const sb = mapB.get(label)
      const va = parseVal(sa?.value)
      const vb = parseVal(sb?.value)
      const lower = LOWER_IS_BETTER.has(label.toUpperCase())
      const ok = va != null && vb != null
      const leadA = ok && (lower ? va < vb : va > vb)
      const leadB = ok && (lower ? vb < va : vb > va)
      const max = ok ? Math.max(Math.abs(va), Math.abs(vb), 1) : 1
      return {
        label,
        valA: sa?.value ?? '–',
        valB: sb?.value ?? '–',
        rankA: sa?.rank,
        rankB: sb?.rank,
        pctA: ok ? Math.max(12, Math.round((Math.abs(va) / max) * 100)) : 0,
        pctB: ok ? Math.max(12, Math.round((Math.abs(vb) / max) * 100)) : 0,
        leadA,
        leadB,
      }
    })
  })()

  const winsA = rows.filter((r) => r.leadA).length
  const winsB = rows.filter((r) => r.leadB).length

  return (
    <section ref={drawerRef} className="card ldr-diff-drawer" aria-label="Inline player comparison">
      <div className="ldr-dd-top">
        <div>
          <span className="games-eyebrow">{title}</span>
          <h3>Inline Head-to-Head Diff</h3>
        </div>
        <div className="ldr-dd-actions">
          <Link to={`/compare?a=${idA}&b=${idB}`} className="prof-outline-btn">
            Open full Compare →
          </Link>
          <button type="button" className="prof-outline-btn" onClick={onClose} aria-label="Close comparison">
            × Close
          </button>
        </div>
      </div>

      {(qa.isLoading || qb.isLoading) && <p className="hint">Loading live player stats…</p>}

      {a && b && (
        <>
          <div className="ldr-dd-players">
            <Link to={`/player/${a.id}`} className="ldr-dd-who left">
              <Avatar name={a.name} jersey={a.jersey} headshot={a.headshot} teamColor={colorA} />
              <div>
                <b style={{ color: colorA }}>{a.name}</b>
                <small>{[a.position, a.team?.abbr].filter(Boolean).join(' · ')}</small>
              </div>
              <span className="ldr-dd-wins num" style={{ borderColor: `${colorA}66`, color: colorA }}>{winsA}</span>
            </Link>

            <span className="ldr-dd-vs">VS</span>

            <Link to={`/player/${b.id}`} className="ldr-dd-who right">
              <span className="ldr-dd-wins num" style={{ borderColor: `${colorB}66`, color: colorB }}>{winsB}</span>
              <div>
                <b style={{ color: colorB }}>{b.name}</b>
                <small>{[b.position, b.team?.abbr].filter(Boolean).join(' · ')}</small>
              </div>
              <Avatar name={b.name} jersey={b.jersey} headshot={b.headshot} teamColor={colorB} />
            </Link>
          </div>

          <div className="ldr-dd-rows">
            {rows.map((r) => (
              <div key={r.label} className="ldr-dd-row">
                <div className="ldr-dd-nums">
                  <span className={`num ${r.leadA ? 'win' : ''}`}>
                    {r.valA} {r.rankA && <small>({r.rankA})</small>}
                  </span>
                  <span className="ldr-dd-lbl">{r.label}</span>
                  <span className={`num ${r.leadB ? 'win' : ''}`}>
                    {r.rankB && <small>({r.rankB}) </small>}{r.valB}
                  </span>
                </div>
                <div className="ldr-dd-bars" aria-hidden="true">
                  <div className="ldr-dd-bar left">
                    <span style={{ width: `${r.pctA}%`, background: colorA, opacity: r.leadB ? 0.32 : 1 }} />
                  </div>
                  <div className="ldr-dd-bar right">
                    <span style={{ width: `${r.pctB}%`, background: colorB, opacity: r.leadA ? 0.32 : 1 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function LeaderCard({
  cat,
  dir,
  multiCatCounts,
  filterTerm,
  featured,
  onCompare,
}: {
  cat: LeaderCategory
  dir: Map<string, TeamInfo>
  multiCatCounts: Map<string, number>
  filterTerm: string
  featured: boolean
  onCompare: (idA: string, idB: string, title?: string) => void
}) {
  const { isCfb } = useLeague()
  const [expanded, setExpanded] = useState(false)
  const gMeta = GROUP_META[cat.group]
  const unitInfo = CAT_UNIT[cat.name]
  const badge = raceBadge(cat)
  const top = cat.leaders[0]
  const runnerUp = cat.leaders[1]
  const topColor = readableColor(top.team.color)
  const maxVal = Math.max(top.value, 1)
  const topRec = teamRecordStr(top.team.id, dir)
  const maxVisible = Math.min(25, cat.leaders.length)

  // When searching, match across the full Top 25 list with original league ranks preserved
  const rankedEntries = useMemo(
    () => cat.leaders.slice(0, maxVisible).map((entry, idx) => ({ entry, rank: idx + 1 })),
    [cat.leaders, maxVisible],
  )

  const filteredEntries = useMemo(() => {
    if (!filterTerm) return rankedEntries
    return rankedEntries.filter(({ entry }) =>
      `${entry.name} ${entry.team.abbr} ${entry.team.name} ${entry.position}`.toLowerCase().includes(filterTerm),
    )
  }, [rankedEntries, filterTerm])

  if (filterTerm && filteredEntries.length === 0) return null

  const podiumTwo = !filterTerm && featured ? rankedEntries.slice(1, 3) : []
  const listStartIdx = !filterTerm && featured ? 3 : 1
  const listRows = filterTerm
    ? filteredEntries
    : expanded
      ? rankedEntries.slice(listStartIdx)
      : rankedEntries.slice(listStartIdx, featured ? 7 : 5)

  return (
    <section
      className={`card ldr-card ${featured && !filterTerm ? 'ldr-card-featured' : ''}`}
      style={{ '--ldr-accent': gMeta.accent } as React.CSSProperties}
    >
      <div className="ldr-card-head">
        <div className="ldr-card-title">
          <span className="ldr-cat-dot" style={{ background: gMeta.accent }} aria-hidden="true" />
          <h3>{cat.title}</h3>
          {badge && <span className={`ldr-race-pill ${badge.tone}`}>{badge.label}</span>}
        </div>
        {runnerUp && (
          <button
            type="button"
            className="ldr-cmp-link"
            onClick={() => onCompare(top.id, runnerUp.id, `${cat.title} · #1 vs #2`)}
          >
            ⇄ Compare #1 vs #2
          </button>
        )}
      </div>

      {/* When not searching: showcase #1 Hero (+ #2/#3 Podium on flagship cards) */}
      {!filterTerm && (
        <div className={featured && podiumTwo.length > 0 ? 'ldr-podium' : undefined}>
          <Link
            to={`/player/${top.id}`}
            className="ldr-hero"
            style={{
              background: `linear-gradient(125deg, ${topColor}3c, var(--bg) 74%)`,
              borderColor: `${topColor}70`,
            }}
          >
            {top.team.logo && <img src={top.team.logo} alt="" className="ldr-hero-wm" aria-hidden="true" />}
            <span className="ldr-rank-1" style={{ background: topColor }}>#1</span>
            <Avatar name={top.name} jersey={top.jersey} headshot={top.headshot} teamColor={topColor} />
            <div className="ldr-hero-info">
              <div className="ldr-hero-name-row">
                <b>{top.name}</b>
                {(multiCatCounts.get(top.id) ?? 0) >= 2 && (
                  <span className="ldr-multi-tag" title={`Top 5 in ${multiCatCounts.get(top.id)} ${isCfb ? 'FBS' : 'NFL'} stat categories`}>
                    ★ {multiCatCounts.get(top.id)}× Top 5
                  </span>
                )}
              </div>
              <small>
                {top.team.logo && <img src={top.team.logo} alt="" width={14} height={14} />}
                {[top.team.abbr, top.position, topRec].filter(Boolean).join(' · ')}
              </small>
            </div>
            <div className="ldr-hero-metric">
              <span className="ldr-hero-val num">{top.displayValue}</span>
              <span className="ldr-hero-unit">{unitInfo?.short ?? ''}</span>
            </div>
          </Link>

          {podiumTwo.length > 0 && (
            <div className="ldr-podium-chasers">
              {podiumTwo.map(({ entry: p, rank }) => {
                const c = readableColor(p.team.color)
                const gap = top.value - p.value
                const delta = getRankDelta(p, rank, dir)
                const rec = teamRecordStr(p.team.id, dir)
                return (
                  <div
                    key={`${p.id}-${rank}`}
                    className="ldr-chaser"
                    style={{ borderColor: `${c}44`, background: `linear-gradient(135deg, ${c}1c, var(--bg) 76%)` }}
                  >
                    <div className="ldr-chaser-top">
                      <span className="ldr-chaser-rank num">#{rank}</span>
                      <span className={`ldr-delta delta-${delta.tone} num`} title={delta.tip}>{delta.text}</span>
                      <span className="ldr-gap num">
                        {gap <= 0.05 ? 'Tied' : `-${fmtGap(gap, cat.name)}`}
                      </span>
                      <button
                        type="button"
                        className="ldr-row-vs"
                        title={`Compare ${top.name} vs ${p.name}`}
                        onClick={() => onCompare(top.id, p.id, `${cat.title} · #1 vs #${rank}`)}
                      >
                        VS #1
                      </button>
                    </div>
                    <Link to={`/player/${p.id}`} className="ldr-chaser-body">
                      <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={c} />
                      <div className="ldr-chaser-who">
                        <b>{p.name}</b>
                        <small>{[p.team.abbr, rec].filter(Boolean).join(' · ')}</small>
                      </div>
                      <span className="ldr-chaser-val num">{p.displayValue}</span>
                    </Link>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className={`ldr-list ${featured && !filterTerm ? 'ldr-list-cols' : ''}`}>
        {listRows.map(({ entry: p, rank }) => {
          const c = readableColor(p.team.color)
          const pct = Math.max(8, Math.min(100, (p.value / maxVal) * 100))
          const delta = getRankDelta(p, rank, dir)
          const gap = top.value - p.value
          const multi = multiCatCounts.get(p.id) ?? 0
          return (
            <div key={`${p.id}-${rank}`} className="ldr-row-wrap">
              <Link to={`/player/${p.id}`} className="ldr-row">
                <span className="ldr-rank num">{rank}</span>
                <span className={`ldr-delta delta-${delta.tone} num`} title={delta.tip}>
                  {delta.text}
                </span>
                <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={c} />
                <div className="ldr-row-main">
                  <div className="ldr-row-top">
                    <b>{p.name}</b>
                    <small>{p.team.abbr}</small>
                    {multi >= 2 && (
                      <span className="ldr-multi-dot" title={`Top 5 in ${multi} categories`}>★{multi}</span>
                    )}
                  </div>
                  <div className="ldr-mini-track">
                    <span style={{ width: `${pct}%`, background: c }} />
                  </div>
                </div>
                <div className="ldr-row-right">
                  <span className="ldr-row-val num">{p.displayValue}</span>
                  {rank > 1 && gap > 0.05 && (
                    <small className="ldr-row-gap num">-{fmtGap(gap, cat.name)}</small>
                  )}
                </div>
              </Link>
              {p.id !== top.id && (
                <button
                  type="button"
                  className="ldr-row-vs"
                  title={`Compare ${top.name} vs ${p.name}`}
                  onClick={() => onCompare(top.id, p.id, `${cat.title} · #1 vs #${rank}`)}
                >
                  VS #1
                </button>
              )}
            </div>
          )
        })}
      </div>

      {!filterTerm && cat.leaders.length > (featured ? 7 : 5) && (
        <button type="button" className="ldr-expand-btn" onClick={() => setExpanded((e) => !e)}>
          {expanded ? `Collapse to Top ${featured ? 7 : 5} ▴` : `Expand Top ${maxVisible} ▾`}
        </button>
      )}
    </section>
  )
}

export default function LeadersPage() {
  const { league, isCfb } = useLeague()
  const [group, setGroup] = useState<Group>('all')
  const [search, setSearch] = useState('')
  const [diffPair, setDiffPair] = useState<{ idA: string; idB: string; title: string } | null>(null)
  const { user } = useAuth()
  const { dir } = useTeamDirectory()
  const query = useQuery({
    queryKey: ['leaders', league],
    queryFn: () => fetchLeaders(league),
    staleTime: 300_000,
  })

  const openDiff = (idA: string, idB: string, title = 'Head-to-Head Diff') => {
    setDiffPair({ idA, idB, title })
    unlockAchievement(user?.uid, 'leaders_diff')
  }

  const filterTerm = search.trim().toLowerCase()

  return (
    <div className="ldr-page">
      <div className="bk-header">
        <div>
          <h1>{isCfb ? 'Heisman Race & CFB Leaders' : 'MVP Race & League Leaders'}</h1>
          <p className="bk-sub">
            {isCfb
              ? 'Live Heisman frontrunners, FBS stat crowns, tight races, and Top 25 college leaderboards.'
              : 'Live MVP frontrunners, statistical crowns, tight races, and Top 25 NFL leaderboards.'}
          </p>
        </div>
      </div>

      <QueryState query={query} what="league leaders" variant="cards">
        {(cats) => {
          // Track players appearing in the Top 5 of 2+ leaderboards ("Multi-Category Stars")
          const multiCatCounts = new Map<string, number>()
          for (const c of cats) {
            c.leaders.slice(0, 5).forEach((p) => {
              multiCatCounts.set(p.id, (multiCatCounts.get(p.id) ?? 0) + 1)
            })
          }

          const activeGroups = group === 'all' ? GROUP_ORDER : [group]

          return (
            <>
              <MvpRace categories={cats} dir={dir} onCompare={openDiff} />

              <KingsStrip categories={cats} dir={dir} onCompare={openDiff} />

              {diffPair && (
                <InlineDiffDrawer
                  idA={diffPair.idA}
                  idB={diffPair.idB}
                  title={diffPair.title}
                  onClose={() => setDiffPair(null)}
                />
              )}

              <div className="ldr-section-head">
                <div className="ldr-controls-left">
                  <h2 className="section">Stat Leaderboards</h2>
                  <Tabs tabs={GROUPS} value={group} onChange={setGroup} />
                </div>
                <div className="ldr-search-wrap">
                  <input
                    type="search"
                    className="ldr-search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isCfb ? 'Filter player or school (e.g. UGA, OSU)…' : 'Filter player or team (e.g. DET, Burrow)…'}
                    aria-label="Filter league leaders by player or team"
                  />
                  {search && (
                    <button type="button" className="ldr-search-clr" onClick={() => setSearch('')} aria-label="Clear filter">
                      ×
                    </button>
                  )}
                </div>
              </div>

              <div className="ldr-groups">
                {activeGroups.map((gKey) => {
                  const gCats = cats.filter((c) => c.group === gKey)
                  if (gCats.length === 0) return null
                  const meta = GROUP_META[gKey]
                  return (
                    <div key={gKey} className="ldr-group-sec">
                      <div className="ldr-group-bar" style={{ '--grp-accent': meta.accent } as React.CSSProperties}>
                        <span className="ldr-group-icon" aria-hidden="true">{meta.icon}</span>
                        <div>
                          <h3>{meta.label}</h3>
                          <small>{meta.sub}</small>
                        </div>
                        <span className="ldr-group-cnt">{gCats.length} stats</span>
                      </div>

                      <div className="ldr-grid">
                        {gCats.map((cat) => (
                          <LeaderCard
                            key={cat.name}
                            cat={cat}
                            dir={dir}
                            multiCatCounts={multiCatCounts}
                            filterTerm={filterTerm}
                            featured={FLAGSHIP_CATS.has(cat.name)}
                            onCompare={openDiff}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )
        }}
      </QueryState>
    </div>
  )
}
