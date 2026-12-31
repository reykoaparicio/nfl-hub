import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { searchPlayers, type PlayerProfile } from '../../api'
import Tabs from '../../components/Tabs'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { exportComparePng } from '../../lib/exportCard'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import { fetchLegendPhotos } from '../games/legendPhotos'
import { usePlayer } from '../player/usePlayer'
import { useScoreboard } from '../scores/useScoreboard'
import {
  findHistoricCompareById,
  getHistoricComparePool,
  historicToPlayerProfile,
  isHistoricCompareId,
  type HistoricCompareEntry,
} from './historicCompareData'
import TeamCompare from './TeamCompare'

const LOWER_IS_BETTER = new Set(['INT', 'FUM', 'SACKED'])
const QUICK_STARS_NFL = ['Josh Allen', 'Lamar Jackson', 'Patrick Mahomes', 'Justin Jefferson', 'Saquon Barkley', 'Ja\'Marr Chase']
const QUICK_STARS_CFB = ['Arch Manning', 'Jeremiah Smith', 'Julian Sayin', 'Dante Moore', 'Darian Mensah', 'LaNorris Sellers', 'Colin Simmons', 'Leonard Moore']
const QUICK_LEGENDS_NFL = [
  'hist:nfl:tom-brady',
  'hist:nfl:peyton-manning',
  'hist:nfl:joe-montana',
  'hist:nfl:jerry-rice',
  'hist:nfl:randy-moss',
  'hist:nfl:barry-sanders',
  'hist:nfl:walter-payton',
  'hist:nfl:lawrence-taylor',
  'hist:nfl:aaron-donald',
  'hist:nfl:ed-reed',
]
const QUICK_LEGENDS_CFB = [
  'hist:cfb:joe-burrow-lsu',
  'hist:cfb:cam-newton-aub',
  'hist:cfb:tim-tebow',
  'hist:cfb:vince-young',
  'hist:cfb:lamar-jackson-lou',
  'hist:cfb:barry-sanders-okst',
  'hist:cfb:reggie-bush-usc',
  'hist:cfb:devonta-smith-ala',
  'hist:cfb:travis-hunter-colo',
  'hist:cfb:caleb-downs-osu-ala',
  'hist:cfb:charles-woodson-mich',
  'hist:cfb:ndamukong-suh-neb',
]

const cleanPhotoName = (name: string) => name.replace(/\s*\([^)]*\)\s*/g, '').trim()

function useComparePlayer(id: string) {
  const { dir } = useTeamDirectory()
  const isHist = isHistoricCompareId(id)
  const entry = useMemo(() => (isHist ? findHistoricCompareById(id) : undefined), [isHist, id])
  const liveQ = usePlayer(isHist ? '' : id)

  const photoQ = useQuery({
    queryKey: ['hist-compare-photo', entry?.id ?? ''],
    queryFn: async () => {
      if (!entry) return undefined
      const baseName = cleanPhotoName(entry.name)
      const map = await fetchLegendPhotos([{ name: baseName, pos: entry.position }])
      return map.get(baseName)
    },
    enabled: Boolean(entry),
    staleTime: 600_000,
  })

  const data = useMemo<PlayerProfile | undefined>(() => {
    if (!isHist) return liveQ.data
    if (!entry) return undefined
    const teamLogo = dir.get(entry.teamId)?.team.logo
    return historicToPlayerProfile(entry, photoQ.data, teamLogo)
  }, [isHist, liveQ.data, entry, dir, photoQ.data])

  return {
    data,
    historic: entry,
    isLoading: isHist ? false : liveQ.isLoading,
  }
}

function useDebounced(value: string, ms: number): string {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function parseStatVal(s?: string): number | null {
  if (!s) return null
  const cleaned = s.replace(/,/g, '').replace(/%$/, '')
  const n = parseFloat(cleaned)
  return Number.isFinite(n) ? n : null
}

function HeroCrest({ color, sweep, tie }: { color: string; sweep: boolean; tie: boolean }) {
  return (
    <svg viewBox="0 0 80 80" className="hero-crest" aria-hidden="true">
      <defs>
        <radialGradient id="hc-glow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity=".55" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hc-shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".58" />
          <stop offset="55%" stopColor="#171b24" stopOpacity=".96" />
          <stop offset="100%" stopColor="#0c0e14" stopOpacity="1" />
        </linearGradient>
      </defs>

      <circle cx="40" cy="40" r="38" fill="url(#hc-glow)" />

      <path
        d="M17 56 C10 47 9 33 15 22 M63 56 C70 47 71 33 65 22"
        fill="none"
        stroke={color}
        strokeOpacity=".58"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />

      <path
        d="M40 8 L64 17 V37.5 C64 53 54 64.5 40 70 C26 64.5 16 53 16 37.5 V17 Z"
        fill="url(#hc-shield)"
        stroke={color}
        strokeWidth="2.4"
      />

      <path
        d="M40 13.5 L58.5 20.5 V37.2 C58.5 49.5 50.6 58.6 40 63.2 C29.4 58.6 21.5 49.5 21.5 37.2 V20.5 Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity=".22"
        strokeWidth="1.2"
      />

      {tie ? (
        <g fill="none" stroke="#eef0f3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="40" y1="24" x2="40" y2="52" />
          <line x1="31" y1="52" x2="49" y2="52" />
          <line x1="27" y1="31" x2="53" y2="31" />
          <path d="M27 31 L23.5 40 H30.5 Z" fill={color} fillOpacity=".28" />
          <path d="M53 31 L49.5 40 H56.5 Z" fill={color} fillOpacity=".28" />
        </g>
      ) : sweep ? (
        <g fill="none" stroke="#eef0f3" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="40" y1="18" x2="40" y2="21.5" stroke={color} strokeWidth="2.2" />
          <line x1="29" y1="21" x2="31.5" y2="23.5" stroke={color} strokeWidth="2" />
          <line x1="51" y1="21" x2="48.5" y2="23.5" stroke={color} strokeWidth="2" />
          <path d="M30 26 H50 V35 C50 41.2 45.6 45.5 40 45.5 C34.4 45.5 30 41.2 30 35 Z" fill={color} fillOpacity=".35" />
          <path d="M30 29 H25 C25 35 27 38 30.8 39" />
          <path d="M50 29 H55 C55 35 53 38 49.2 39" />
          <path d="M40 45.5 V52.5 M33 52.5 H47" />
        </g>
      ) : (
        <polygon
          points="40,21 45,32.2 57.2,33.5 48,41.8 50.6,53.8 40,47.6 29.4,53.8 32,41.8 22.8,33.5 35,32.2"
          fill={color}
          stroke="#eef0f3"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

interface StatRowData {
  label: string
  sa?: PlayerProfile['summary'][number]
  sb?: PlayerProfile['summary'][number]
  va: number | null
  vb: number | null
  leadA: boolean
  leadB: boolean
  deltaA: string | null
  deltaB: string | null
  pctDiff: number
  lowerBetter: boolean
}

interface Verdict {
  rows: StatRowData[]
  winsA: number
  winsB: number
  ties: number
  compared: number
  winner: 'a' | 'b' | 'tie' | null
  tier: 'sweep' | 'clear' | 'slight' | 'tie' | null
  biggestEdge: { label: string; delta: string } | null
}

function pctNum(hi: number, lo: number): number {
  if (hi <= 0 || lo <= 0) return 0
  const pct = Math.round(((hi - lo) / lo) * 100)
  return pct <= 999 ? pct : 0
}

function evaluateComparison(a?: PlayerProfile, b?: PlayerProfile): Verdict {
  if (!a || !b) {
    return { rows: [], winsA: 0, winsB: 0, ties: 0, compared: 0, winner: null, tier: null, biggestEdge: null }
  }
  const mapA = new Map(a.summary.map((s) => [s.label, s]))
  const mapB = new Map(b.summary.map((s) => [s.label, s]))
  const labels = [...new Set([...a.summary.map((s) => s.label), ...b.summary.map((s) => s.label)])]

  let winsA = 0
  let winsB = 0
  let ties = 0
  let compared = 0

  const rows: StatRowData[] = labels.map((label) => {
    const sa = mapA.get(label)
    const sb = mapB.get(label)
    const va = parseStatVal(sa?.value)
    const vb = parseStatVal(sb?.value)
    const lowerBetter = LOWER_IS_BETTER.has(label.toUpperCase())
    const comparable = va != null && vb != null
    const leadA = comparable && (lowerBetter ? va < vb : va > vb)
    const leadB = comparable && (lowerBetter ? vb < va : vb > va)

    if (comparable) {
      compared++
      if (leadA) winsA++
      else if (leadB) winsB++
      else ties++
    }

    const pA = leadA && !lowerBetter && va != null && vb != null ? pctNum(va, vb) : 0
    const pB = leadB && !lowerBetter && va != null && vb != null ? pctNum(vb, va) : 0

    return {
      label,
      sa,
      sb,
      va,
      vb,
      leadA,
      leadB,
      deltaA: pA >= 20 ? `+${pA}%` : null,
      deltaB: pB >= 20 ? `+${pB}%` : null,
      pctDiff: Math.max(pA, pB),
      lowerBetter,
    }
  })

  if (compared === 0) {
    return { rows, winsA: 0, winsB: 0, ties: 0, compared: 0, winner: null, tier: null, biggestEdge: null }
  }
  if (winsA === winsB) {
    return { rows, winsA, winsB, ties, compared, winner: 'tie', tier: 'tie', biggestEdge: null }
  }

  const winner: 'a' | 'b' = winsA > winsB ? 'a' : 'b'
  const hi = Math.max(winsA, winsB)
  const lo = Math.min(winsA, winsB)
  const tier: Verdict['tier'] =
    lo === 0 && compared >= 2 ? 'sweep' : hi - lo >= 2 || hi / compared >= 0.7 ? 'clear' : 'slight'

  const winRows = rows
    .filter((r) => (winner === 'a' ? r.leadA && r.deltaA : r.leadB && r.deltaB))
    .sort((x, y) => y.pctDiff - x.pctDiff)
  const top = winRows[0]
  const biggestEdge = top
    ? { label: top.label, delta: (winner === 'a' ? top.deltaA : top.deltaB)! }
    : null

  return { rows, winsA, winsB, ties, compared, winner, tier, biggestEdge }
}

type PickerScope = 'all' | 'active' | 'legends'
type LegendPosFilter = 'ALL' | 'QB' | 'RB' | 'WR' | 'DEF'

const LEGEND_POS_FILTERS: { id: LegendPosFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'QB', label: 'QB' },
  { id: 'RB', label: 'RB' },
  { id: 'WR', label: 'WR / TE' },
  { id: 'DEF', label: 'DEF' },
]

function matchesLegendPos(pos: string, filter: LegendPosFilter): boolean {
  if (filter === 'ALL') return true
  if (filter === 'QB') return pos === 'QB'
  if (filter === 'RB') return pos === 'RB'
  if (filter === 'WR') return pos === 'WR' || pos === 'TE'
  return pos !== 'QB' && pos !== 'RB' && pos !== 'WR' && pos !== 'TE'
}

function PlayerPickerCard({
  slotLabel,
  otherId,
  onSelect,
}: {
  slotLabel: string
  otherId: string
  onSelect: (id: string) => void
}) {
  const { league, isCfb } = useLeague()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<PickerScope>('all')
  const [posFilter, setPosFilter] = useState<LegendPosFilter>('ALL')
  const [legendPhotos, setLegendPhotos] = useState<Record<string, string>>({})
  const debounced = useDebounced(query.trim(), 200)
  const searchQ = useQuery({
    queryKey: ['search-players', league, debounced],
    queryFn: () => searchPlayers(debounced, league),
    enabled: scope !== 'legends' && debounced.length >= 2,
    staleTime: 60_000,
  })

  const historicPool = useMemo(() => getHistoricComparePool(league), [league])
  const quickStars = isCfb ? QUICK_STARS_CFB : QUICK_STARS_NFL
  const quickLegendIds = isCfb ? QUICK_LEGENDS_CFB : QUICK_LEGENDS_NFL
  const quickLegends = useMemo(
    () =>
      quickLegendIds
        .map((id) => findHistoricCompareById(id))
        .filter((x): x is HistoricCompareEntry => Boolean(x && x.id !== otherId)),
    [quickLegendIds, otherId],
  )

  const matchingLegends = useMemo(() => {
    const term = query.trim().toLowerCase()
    const base = historicPool.filter(
      (h) => h.id !== otherId && (scope !== 'legends' || matchesLegendPos(h.position, posFilter)),
    )
    if (!term) return scope === 'legends' ? base : []
    return base.filter((h) =>
      `${h.name} ${h.teamAbbr} ${h.teamName} ${h.position} ${h.eraLabel}`.toLowerCase().includes(term),
    )
  }, [historicPool, otherId, query, scope, posFilter])

  const liveHits = useMemo(
    () => (scope === 'legends' ? [] : (searchQ.data ?? []).filter((hit) => hit.id !== otherId).slice(0, 6)),
    [scope, searchQ.data, otherId],
  )

  const visibleLegends = useMemo(
    () => (scope === 'active' ? [] : scope === 'legends' ? matchingLegends : matchingLegends.slice(0, 10)),
    [scope, matchingLegends],
  )

  const missingLegendKey = useMemo(
    () =>
      visibleLegends
        .slice(0, 12)
        .filter((l) => !(cleanPhotoName(l.name) in legendPhotos))
        .map((l) => `${cleanPhotoName(l.name)}|${l.position}`)
        .join(';;'),
    [visibleLegends, legendPhotos],
  )

  useEffect(() => {
    if (!missingLegendKey) return
    let cancelled = false
    const targets = missingLegendKey.split(';;').map((pair) => {
      const [name, pos] = pair.split('|')
      return { name, pos }
    })
    void fetchLegendPhotos(targets).then((map) => {
      if (cancelled) return
      setLegendPhotos((cur) => {
        const next = { ...cur }
        for (const t of targets) next[t.name] = map.get(t.name) ?? ''
        return next
      })
    })
    return () => { cancelled = true }
  }, [missingLegendKey])

  const showBrowseList = scope === 'legends' || debounced.length >= 2

  return (
    <div className="card cmp-slot picker">
      <div className="cmp-pick-head">
        <span className="cmp-pick-title">{slotLabel}</span>
        <div className="seg cmp-scope-seg" role="group" aria-label="Filter player pool">
          <button type="button" className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>All</button>
          <button type="button" className={scope === 'active' ? 'on' : ''} onClick={() => setScope('active')}>Active</button>
          <button type="button" className={scope === 'legends' ? 'on' : ''} onClick={() => setScope('legends')}>
            Legends ({historicPool.length})
          </button>
        </div>
      </div>

      <input
        type="search"
        className="prof-search cmp-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={
          scope === 'legends'
            ? (isCfb ? `Filter ${historicPool.length} CFB legends (Burrow, Tebow, Downs)…` : `Filter ${historicPool.length} NFL legends (Brady, Rice, LT)…`)
            : (isCfb ? 'Search active CFB stars or legends…' : 'Search active NFL stars or legends…')
        }
        aria-label={slotLabel}
      />

      {scope === 'legends' && (
        <div className="cmp-pos-pills" role="group" aria-label="Filter legends by position">
          {LEGEND_POS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`cmp-pos-pill ${posFilter === f.id ? 'on' : ''}`}
              onClick={() => setPosFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
          <span className="cmp-pos-cnt num">{matchingLegends.length}</span>
        </div>
      )}

      {!showBrowseList ? (
        <div className="cmp-quick">
          <small>Active stars</small>
          <div className="cmp-quick-chips">
            {quickStars.map((name) => (
              <button key={name} type="button" className="cmp-qchip" onClick={() => setQuery(name)}>
                {name}
              </button>
            ))}
          </div>
          {scope !== 'active' && quickLegends.length > 0 && (
            <>
              <div className="cmp-qhead-row">
                <small className="cmp-qhead-leg">★ Historic legends</small>
                <button type="button" className="linklike cmp-browse-all" onClick={() => setScope('legends')}>
                  Browse all {historicPool.length} →
                </button>
              </div>
              <div className="cmp-quick-chips">
                {quickLegends.map((leg) => (
                  <button
                    key={leg.id}
                    type="button"
                    className="cmp-qchip cmp-qchip-leg"
                    onClick={() => onSelect(leg.id)}
                  >
                    {leg.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className={`cmp-hits ${scope === 'legends' ? 'cmp-hits-tall' : ''}`}>
          {visibleLegends.map((leg) => {
            const img = legendPhotos[cleanPhotoName(leg.name)]
            return (
              <button key={leg.id} type="button" className="hit cmp-hit-leg" onClick={() => onSelect(leg.id)}>
                {img ? (
                  <img src={img} alt="" width={28} height={28} className="cmp-hit-img" referrerPolicy="no-referrer" />
                ) : (
                  <span className="hit-badge cmp-leg-badge">{leg.position}</span>
                )}
                <b>{leg.name}</b>
                <small>{[leg.teamAbbr, leg.eraLabel].filter(Boolean).join(' · ')}</small>
              </button>
            )
          })}

          {scope !== 'legends' && searchQ.isFetching && liveHits.length === 0 && (
            <p className="hint">Searching active players…</p>
          )}

          {liveHits.map((hit) => (
            <button key={hit.id} type="button" className="hit" onClick={() => onSelect(hit.id)}>
              {hit.headshot ? <img src={hit.headshot} alt="" width={28} height={28} className="cmp-hit-img" referrerPolicy="no-referrer" /> : <span className="noimg" />}
              <b>{hit.name}</b>
              <small>{[hit.position, hit.teamAbbr].filter(Boolean).join(' · ')}</small>
            </button>
          ))}

          {!searchQ.isFetching && liveHits.length === 0 && matchingLegends.length === 0 && (
            <p className="hint">No players found.</p>
          )}
        </div>
      )}
    </div>
  )
}

function SelectedPreviewCard({
  player,
  onClear,
}: {
  player: PlayerProfile
  onClear: () => void
}) {
  const color = readableColor(player.team?.color ?? '#555')
  const isHist = isHistoricCompareId(player.id)
  return (
    <div
      className="card cmp-slot filled"
      style={{ background: `linear-gradient(130deg, ${color}30, var(--card) 68%)` }}
    >
      <div className="cmp-slot-top">
        <div
          className="sd-portrait sm"
          style={{
            boxShadow: `0 0 0 2px ${color}`,
            background: `radial-gradient(circle at 50% 35%, ${color}44, #0e1013 78%)`,
          }}
        >
          {player.headshot ? <img src={player.headshot} alt={player.name} referrerPolicy="no-referrer" /> : <span>{player.jersey || player.name.slice(0, 2)}</span>}
        </div>
        <div className="cmp-slot-meta">
          <div className="cmp-name-row">
            {isHist ? (
              <span className="cmp-pname">{player.name}</span>
            ) : (
              <Link to={`/player/${player.id}`} className="cmp-pname">{player.name}</Link>
            )}
            {isHist && <span className="cmp-leg-pill">LEGEND</span>}
          </div>
          <small>{[player.jersey && `#${player.jersey}`, player.position, player.team?.name].filter(Boolean).join(' · ')}</small>
        </div>
        <button type="button" className="prof-outline-btn cmp-chg" onClick={onClear}>Change</button>
      </div>
      <div className="cmp-slot-facts">
        {[player.summaryTitle && isHist ? player.summaryTitle : null, player.height, player.weight, player.age != null && `Age ${player.age}`, player.experience].filter(Boolean).join(' · ')}
      </div>
    </div>
  )
}

function FighterColumn({
  p,
  color,
  wins,
  status,
  badgeText,
  onChange,
  onSwap,
}: {
  p: PlayerProfile
  color: string
  wins: number
  status: 'win' | 'lose' | 'even'
  badgeText: string | null
  onChange: () => void
  onSwap: () => void
}) {
  const isHist = isHistoricCompareId(p.id)
  return (
    <div className={`sd-side ${status}`}>
      {p.team?.logo && <img src={p.team.logo} alt="" className="sd-logo-wm" aria-hidden="true" />}

      <div className="sd-portrait-wrap">
        <div
          className="sd-portrait"
          style={{
            boxShadow:
              status === 'win'
                ? `0 0 0 3px ${color}, 0 0 34px ${color}77`
                : `0 0 0 2px ${color}66`,
            background: `radial-gradient(circle at 50% 32%, ${color}50, #0d1016 78%)`,
          }}
        >
          {p.headshot ? <img src={p.headshot} alt={p.name} referrerPolicy="no-referrer" /> : <span>{p.jersey || p.name.slice(0, 2)}</span>}
        </div>
        {p.team?.logo && (
          <span className="sd-team-chip" style={{ borderColor: `${color}88` }}>
            <img src={p.team.logo} alt={p.team.abbr} width={18} height={18} />
          </span>
        )}
      </div>

      {/* Docked Change / Swap controls directly beneath each headshot */}
      <div className="sd-dock-actions">
        <button type="button" className="sd-change-btn" onClick={onChange}>
          Change
        </button>
        <button type="button" className="sd-change-btn" onClick={onSwap} title="Swap left and right players">
          ⇄ Swap
        </button>
      </div>

      <div className="sd-player">
        {isHist ? (
          <span className="sd-name">{p.name}</span>
        ) : (
          <Link to={`/player/${p.id}`} className="sd-name">{p.name}</Link>
        )}
        <small>
          {isHist && <span className="cmp-leg-pill sm">LEGEND</span>}
          {[p.jersey && `#${p.jersey}`, p.position, p.team?.abbr].filter(Boolean).join(' · ')}
        </small>
      </div>

      <div className="sd-tally-row">
        <div className="sd-tally" style={{ borderColor: status === 'win' ? `${color}88` : undefined }}>
          <span className="num" style={{ color: status === 'win' ? color : undefined }}>{wins}</span>
          <small>WON</small>
        </div>
        {badgeText && (
          <span className="sd-win-pill" style={{ background: color, color: '#07140e' }}>
            {badgeText}
          </span>
        )}
      </div>
    </div>
  )
}

function ShowdownHero({
  a,
  b,
  v,
  onChangeA,
  onChangeB,
  onSwap,
}: {
  a: PlayerProfile
  b: PlayerProfile
  v: Verdict
  onChangeA: () => void
  onChangeB: () => void
  onSwap: () => void
}) {
  const colorA = readableColor(a.team?.color ?? '#2ee59d')
  const colorB = readableColor(b.team?.color ?? '#5ab0ff')
  const isTie = !v.winner || v.winner === 'tie'
  const isSweep = v.tier === 'sweep'
  const winP = v.winner === 'a' ? a : b
  const winColor = isTie ? '#8b919b' : v.winner === 'a' ? colorA : colorB
  const winBadge = isSweep ? 'SWEEP' : v.tier === 'clear' ? 'LEADER' : 'EDGE'

  const eyebrow = !v.winner
    ? 'Head-to-Head Matchup'
    : isTie
      ? 'Tale of the Tape · Deadlock'
      : isSweep
        ? 'Unanimous Verdict · Clean Sweep'
        : v.tier === 'clear'
          ? 'Tale of the Tape · Clear Edge'
          : 'Tale of the Tape · Slight Edge'

  const headline = !v.winner
    ? `${a.name} vs ${b.name}`
    : isTie
      ? 'Dead Even Matchup'
      : isSweep
        ? `${winP.name} owns the matchup`
        : v.tier === 'clear'
          ? `${winP.name} takes the clear edge`
          : `${winP.name} noses ahead`

  const totalWins = v.winsA + v.winsB
  const pctA = totalWins > 0 ? (v.winsA / totalWins) * 100 : 50
  const pctB = totalWins > 0 ? (v.winsB / totalWins) * 100 : 50

  return (
    <section
      className="card showdown-hero"
      style={{
        borderColor: `${winColor}66`,
        background: `radial-gradient(circle at 12% 30%, ${colorA}38, transparent 42%), radial-gradient(circle at 88% 30%, ${colorB}38, transparent 42%), linear-gradient(180deg, #161a23 0%, #11141a 100%)`,
      }}
    >
      <svg className="showdown-bg-svg" viewBox="0 0 900 260" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="#ffffff" strokeOpacity=".04" strokeWidth="1.5">
          <line x1="140" y1="0" x2="50" y2="260" />
          <line x1="178" y1="0" x2="88" y2="260" />
          <line x1="722" y1="0" x2="812" y2="260" />
          <line x1="760" y1="0" x2="850" y2="260" />
        </g>
        <line x1="450" y1="18" x2="450" y2="242" stroke="#ffffff" strokeOpacity=".05" strokeDasharray="4 6" />
      </svg>

      <div className="sd-stage">
        <FighterColumn
          p={a}
          color={colorA}
          wins={v.winsA}
          status={v.winner === 'a' ? 'win' : v.winner === 'b' ? 'lose' : 'even'}
          badgeText={v.winner === 'a' ? winBadge : null}
          onChange={onChangeA}
          onSwap={onSwap}
        />

        <div className="sd-center">
          <HeroCrest color={winColor} sweep={isSweep} tie={isTie} />
          <span className="verdict-eyebrow" style={{ color: isTie ? undefined : winColor }}>{eyebrow}</span>
          <h2>{headline}</h2>

          {v.compared > 0 && (
            <div className="sd-cats" aria-label={`Category breakdown ${v.winsA} to ${v.winsB}`}>
              {v.rows.map((r) => {
                if (r.va == null || r.vb == null) return null
                const bg = r.leadA ? colorA : r.leadB ? colorB : '#3a414f'
                return (
                  <span
                    key={r.label}
                    className="sd-cat-chip"
                    style={{ borderColor: `${bg}88`, background: `${bg}24` }}
                    title={`${r.label}: ${r.sa?.value ?? '–'} vs ${r.sb?.value ?? '–'}`}
                  >
                    <i style={{ background: bg }} />
                    {r.label}
                  </span>
                )
              })}
            </div>
          )}

          {v.biggestEdge && (
            <div className="sd-highlight">
              Biggest separation: <b>{v.biggestEdge.delta}</b> in <span>{v.biggestEdge.label}</span>
            </div>
          )}
        </div>

        <FighterColumn
          p={b}
          color={colorB}
          wins={v.winsB}
          status={v.winner === 'b' ? 'win' : v.winner === 'a' ? 'lose' : 'even'}
          badgeText={v.winner === 'b' ? winBadge : null}
          onChange={onChangeB}
          onSwap={onSwap}
        />
      </div>

      {/* full-width dominance meter across bottom edge */}
      {totalWins > 0 && (
        <div className="sd-meter" aria-hidden="true">
          <span style={{ width: `${pctA}%`, background: colorA, opacity: v.winner === 'b' ? 0.35 : 1 }} />
          <span style={{ width: `${pctB}%`, background: colorB, opacity: v.winner === 'a' ? 0.35 : 1 }} />
        </div>
      )}
    </section>
  )
}

function ComparisonBody({
  a,
  b,
  histA,
  histB,
  v,
  onChangeA,
  onChangeB,
  onSwap,
}: {
  a: PlayerProfile
  b: PlayerProfile
  histA?: HistoricCompareEntry
  histB?: HistoricCompareEntry
  v: Verdict
  onChangeA: () => void
  onChangeB: () => void
  onSwap: () => void
}) {
  const colorA = readableColor(a.team?.color ?? '#2ee59d')
  const colorB = readableColor(b.team?.color ?? '#5ab0ff')

  const seasonHeader =
    histA && histB
      ? 'Peak Season Comparison'
      : histA || histB
        ? 'Peak Legend vs Current Season'
        : a.summaryTitle || b.summaryTitle || 'Season stats'

  const legacyRows: [string, string, string][] =
    histA || histB
      ? [
          ['Season Compared', histA?.eraLabel ?? (a.summaryTitle || 'Current Season'), histB?.eraLabel ?? (b.summaryTitle || 'Current Season')],
          ['Championships', histA?.legacy.titles ?? 'Active Career', histB?.legacy.titles ?? 'Active Career'],
          ['Major Honors', histA?.legacy.accolades ?? (a.status || 'Active'), histB?.legacy.accolades ?? (b.status || 'Active')],
          ['Career Totals', histA?.legacy.careerTotals ?? 'In Progress', histB?.legacy.careerTotals ?? 'In Progress'],
        ]
      : []

  const vitals: [string, string, string][] = [
    ['Position', a.positionName || a.position || '–', b.positionName || b.position || '–'],
    ['Height', a.height || '–', b.height || '–'],
    ['Weight', a.weight || '–', b.weight || '–'],
    ['Age', a.age != null ? `${a.age}` : '–', b.age != null ? `${b.age}` : '–'],
    ['Experience', a.experience || '–', b.experience || '–'],
    ['College', a.college || '–', b.college || '–'],
    ['Draft', a.draft || '–', b.draft || '–'],
  ]

  return (
    <>
      <ShowdownHero a={a} b={b} v={v} onChangeA={onChangeA} onChangeB={onChangeB} onSwap={onSwap} />

      {v.rows.length > 0 && (
        <section className="card statpanel cmp-panel">
          <div className="stat-teams">
            <span style={{ color: colorA }}>{a.name}</span>
            <span className="cmp-season-lbl">{seasonHeader}</span>
            <span style={{ color: colorB }}>{b.name}</span>
          </div>

          <div className="cmp-rows">
            {v.rows.map((row) => {
              const va = row.va != null && row.va >= 0 ? row.va : null
              const vb = row.vb != null && row.vb >= 0 ? row.vb : null
              // For lower-is-better stats (INT, FUM, SACKED), invert weights so fewer turnovers pushes the bar.
              const wA = va != null && vb != null ? (row.lowerBetter ? vb + 0.5 : va) : 0
              const wB = va != null && vb != null ? (row.lowerBetter ? va + 0.5 : vb) : 0
              const total = wA + wB
              const maxMag = Math.max(wA, wB, 1)
              const magA = total > 0 ? Math.max(10, Math.round((wA / maxMag) * 100)) : 0
              const magB = total > 0 ? Math.max(10, Math.round((wB / maxMag) * 100)) : 0

              return (
                <div key={row.label} className="cmp-stat-card">
                  <div className="cmp cmp-row-lg">
                    <span className={`num ${row.leadA ? 'lead cmp-win' : ''}`}>
                      {row.sa?.value ?? '–'}
                      {row.sa?.rank && <small className="cmp-rank"> ({row.sa.rank})</small>}
                      {row.deltaA && <span className="cmp-delta">{row.deltaA}</span>}
                    </span>
                    <span className="lbl">{row.label}</span>
                    <span className={`num ${row.leadB ? 'lead cmp-win' : ''}`}>
                      {row.deltaB && <span className="cmp-delta">{row.deltaB}</span>}
                      {row.sb?.rank && <small className="cmp-rank">({row.sb.rank}) </small>}
                      {row.sb?.value ?? '–'}
                    </span>
                  </div>

                  {/* Dual-tone mirrored magnitude bar alongside ranks */}
                  {total > 0 ? (
                    <div className="cmp-mag-wrap" aria-hidden="true">
                      <div className="cmp-mag-half left">
                        <span
                          style={{
                            width: `${magA}%`,
                            background: `linear-gradient(90deg, ${colorA}55, ${colorA})`,
                            opacity: row.leadB ? 0.35 : 1,
                            boxShadow: row.leadA ? `0 0 10px ${colorA}66` : undefined,
                          }}
                        />
                      </div>
                      <span className="cmp-mag-axis" />
                      <div className="cmp-mag-half right">
                        <span
                          style={{
                            width: `${magB}%`,
                            background: `linear-gradient(90deg, ${colorB}, ${colorB}55)`,
                            opacity: row.leadA ? 0.35 : 1,
                            boxShadow: row.leadB ? `0 0 10px ${colorB}66` : undefined,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="cmp-bar tug-bar empty" aria-hidden="true" />
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {legacyRows.length > 0 && (
        <section className="card list cmp-legacy-card">
          <div className="statrow head">
            <span style={{ color: colorA }}>{a.name}</span>
            <span>★ Legacy &amp; Career Resume</span>
            <span style={{ color: colorB }}>{b.name}</span>
          </div>
          {legacyRows.map(([lbl, va, vb]) => (
            <div className="statrow" key={lbl}>
              <span>{va}</span>
              <span className="lbl">{lbl}</span>
              <span>{vb}</span>
            </div>
          ))}
        </section>
      )}

      <section className="card list">
        <div className="statrow head">
          <span style={{ color: colorA }}>{a.name}</span>
          <span>Bio &amp; Vitals</span>
          <span style={{ color: colorB }}>{b.name}</span>
        </div>
        {vitals.map(([lbl, va, vb]) => (
          <div className="statrow" key={lbl}>
            <span>{va}</span>
            <span className="lbl">{lbl}</span>
            <span>{vb}</span>
          </div>
        ))}
      </section>
    </>
  )
}

type CompareMode = 'players' | 'teams'
const MODES: { id: CompareMode; label: string }[] = [
  { id: 'players', label: 'Players' },
  { id: 'teams', label: 'Teams' },
]

export default function ComparePage() {
  const { league } = useLeague()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const mode: CompareMode = params.get('mode') === 'teams' ? 'teams' : 'players'
  const idA = params.get('a') ?? ''
  const idB = params.get('b') ?? ''
  const teamA = params.get('ta') ?? ''
  const teamB = params.get('tb') ?? ''

  const setMode = (nextMode: CompareMode) => {
    const next = new URLSearchParams(params)
    if (nextMode === 'teams') next.set('mode', 'teams')
    else next.delete('mode')
    setParams(next, { replace: true })
  }

  const setSlot = (slot: 'a' | 'b' | 'ta' | 'tb', id: string) => {
    const next = new URLSearchParams(params)
    if (id) next.set(slot, id)
    else next.delete(slot)
    setParams(next, { replace: true })
  }

  const swap = () => {
    const next = new URLSearchParams(params)
    if (mode === 'teams') {
      if (teamB) next.set('ta', teamB); else next.delete('ta')
      if (teamA) next.set('tb', teamA); else next.delete('tb')
    } else {
      if (idB) next.set('a', idB); else next.delete('a')
      if (idA) next.set('b', idA); else next.delete('b')
    }
    setParams(next, { replace: true })
  }

  const qa = useComparePlayer(mode === 'players' ? idA : '')
  const qb = useComparePlayer(mode === 'players' ? idB : '')
  const board = useScoreboard()

  const verdict = useMemo(
    () => evaluateComparison(qa.data, qb.data),
    [qa.data, qb.data],
  )

  const bothPlayersReady = mode === 'players' && Boolean(idA && idB && qa.data && qb.data)
  const canSwap = mode === 'teams' ? Boolean(teamA && teamB) : bothPlayersReady

  useEffect(() => {
    if (bothPlayersReady) unlockAchievement(user?.uid, 'compare_tape')
  }, [bothPlayersReady, user?.uid])

  const handleSavePng = () => {
    if (!qa.data || !qb.data) return
    const a = qa.data
    const b = qb.data
    const winP = verdict.winner === 'a' ? a : b
    const eyebrow = !verdict.winner
      ? 'Head-to-Head Matchup'
      : verdict.winner === 'tie'
        ? 'Tale of the Tape · Deadlock'
        : verdict.tier === 'sweep'
          ? 'Unanimous Verdict · Clean Sweep'
          : verdict.tier === 'clear'
            ? 'Tale of the Tape · Clear Edge'
            : 'Tale of the Tape · Slight Edge'
    const headline = !verdict.winner
      ? `${a.name} vs ${b.name}`
      : verdict.winner === 'tie'
        ? 'Dead Even Matchup'
        : verdict.tier === 'sweep'
          ? `${winP.name} owns the matchup`
          : verdict.tier === 'clear'
            ? `${winP.name} takes the clear edge`
            : `${winP.name} noses ahead`

    exportComparePng({
      league,
      nameA: a.name,
      subA: [a.position, a.team?.abbr].filter(Boolean).join(' · '),
      colorA: readableColor(a.team?.color ?? '#2ee59d'),
      winsA: verdict.winsA,
      nameB: b.name,
      subB: [b.position, b.team?.abbr].filter(Boolean).join(' · '),
      colorB: readableColor(b.team?.color ?? '#5ab0ff'),
      winsB: verdict.winsB,
      eyebrow,
      headline,
      stamp: board.data?.current.label,
      rows: verdict.rows.map((r) => ({
        label: r.label,
        valA: r.sa?.value ?? '–',
        valB: r.sb?.value ?? '–',
        numA: r.va,
        numB: r.vb,
        leadA: r.leadA,
        leadB: r.leadB,
        lowerBetter: r.lowerBetter,
      })),
    })
    unlockAchievement(user?.uid, 'compare_export')
  }

  return (
    <div className="page-narrow cmp-page">
      <div className="cmp-head-row">
        <div>
          <h1>{mode === 'teams' ? 'Team Comparison' : 'Player Comparison'}</h1>
          <p className="bk-sub">
            {mode === 'teams'
              ? 'Head-to-head team records, scoring, and season splits.'
              : 'Head-to-head stats, rankings, and vitals — active stars & all-time legends.'}
          </p>
        </div>
        <div className="bk-actions">
          {canSwap && (
            <button type="button" className="prof-outline-btn" onClick={swap}>
              ⇄ Swap sides
            </button>
          )}
          {bothPlayersReady && (
            <button type="button" className="prof-outline-btn" onClick={handleSavePng}>
              ↓ Save PNG
            </button>
          )}
        </div>
      </div>

      <Tabs tabs={MODES} value={mode} onChange={setMode} />

      {mode === 'teams' ? (
        <TeamCompare idA={teamA} idB={teamB} onSet={(slot, id) => setSlot(slot, id)} />
      ) : bothPlayersReady && qa.data && qb.data ? (
        <ComparisonBody
          a={qa.data}
          b={qb.data}
          histA={qa.historic}
          histB={qb.historic}
          v={verdict}
          onChangeA={() => setSlot('a', '')}
          onChangeB={() => setSlot('b', '')}
          onSwap={swap}
        />
      ) : (
        <>
          <div className="cmp-slots">
            {idA && qa.data ? (
              <SelectedPreviewCard player={qa.data} onClear={() => setSlot('a', '')} />
            ) : idA && qa.isLoading ? (
              <div className="card cmp-slot"><p className="hint">Loading player…</p></div>
            ) : (
              <PlayerPickerCard slotLabel="Player 1" otherId={idB} onSelect={(id) => setSlot('a', id)} />
            )}

            {idB && qb.data ? (
              <SelectedPreviewCard player={qb.data} onClear={() => setSlot('b', '')} />
            ) : idB && qb.isLoading ? (
              <div className="card cmp-slot"><p className="hint">Loading player…</p></div>
            ) : (
              <PlayerPickerCard slotLabel="Player 2" otherId={idA} onSelect={(id) => setSlot('b', id)} />
            )}
          </div>
          <p className="msg">Pick two players above to launch the Tale of the Tape showdown.</p>
        </>
      )}
    </div>
  )
}
