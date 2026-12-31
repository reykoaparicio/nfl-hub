import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { LeaderCategory, LeaderEntry } from '../../api'
import type { TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useLeague } from '../../lib/league'
import { makeRankDelta, syncRankSnapshot, type RankDelta } from '../../lib/rankHistory'
import Avatar from '../game/Avatar'

interface Candidate {
  player: LeaderEntry
  teamInfo?: TeamInfo
  score: number
  index: number
  stats: { label: string; value: string; rank: number }[]
  voteLine?: string
}

interface HeismanBallotEntry {
  id: string
  name: string
  jersey: string
  position: string
  teamId: string
  teamAbbr: string
  teamName: string
  teamColor: string
  points: number
  firstPlaceVotes: number
  /** Pre-Championship Weekend rank (Dec 5, 2026) — unchanged #1 shows no arrow. */
  prevRank: number
  stats: { label: string; value: string }[]
}

/** Official 92nd Heisman Trophy voting results (awarded Dec 12, 2026 in New York City). */
const HEISMAN_2026_BALLOT: HeismanBallotEntry[] = [
  {
    id: '5079720',
    name: 'Jeremiah Smith',
    jersey: '4',
    position: 'WR',
    teamId: '194',
    teamAbbr: 'OSU',
    teamName: 'Ohio State Buckeyes',
    teamColor: '#ba0c2f',
    points: 2341,
    firstPlaceVotes: 618,
    prevRank: 1,
    stats: [
      { label: 'REC YDS', value: '1,572' },
      { label: 'REC TD', value: '20' },
      { label: 'REC', value: '94' },
    ],
  },
  {
    id: '5105849',
    name: 'Devon Dampier',
    jersey: '4',
    position: 'QB',
    teamId: '254',
    teamAbbr: 'UTAH',
    teamName: 'Utah Utes',
    teamColor: '#be0000',
    points: 1844,
    firstPlaceVotes: 253,
    prevRank: 3,
    stats: [
      { label: 'PASS YDS', value: '3,500' },
      { label: 'PASS TD', value: '35' },
    ],
  },
  {
    id: '4920227',
    name: 'Gio Lopez',
    jersey: '3',
    position: 'QB',
    teamId: '154',
    teamAbbr: 'WAKE',
    teamName: 'Wake Forest Demon Deacons',
    teamColor: '#c8a951',
    points: 623,
    firstPlaceVotes: 23,
    prevRank: 5,
    stats: [
      { label: 'PASS YDS', value: '3,123' },
      { label: 'PASS TD', value: '25' },
    ],
  },
  {
    id: '5121169',
    name: 'Darian Mensah',
    jersey: '10',
    position: 'QB',
    teamId: '2390',
    teamAbbr: 'MIA',
    teamName: 'Miami Hurricanes',
    teamColor: '#f47423',
    points: 286,
    firstPlaceVotes: 10,
    prevRank: 2,
    stats: [
      { label: 'PASS YDS', value: '4,585' },
      { label: 'PASS TD', value: '39' },
    ],
  },
  {
    id: '4685578',
    name: 'Gunner Stockton',
    jersey: '14',
    position: 'QB',
    teamId: '61',
    teamAbbr: 'UGA',
    teamName: 'Georgia Bulldogs',
    teamColor: '#ba0c2f',
    points: 207,
    firstPlaceVotes: 17,
    prevRank: 4,
    stats: [
      { label: 'PASS YDS', value: '2,878' },
      { label: 'PASS TD', value: '27' },
    ],
  },
]

function buildHeismanCandidates(dir: Map<string, TeamInfo>): Candidate[] {
  const maxPts = HEISMAN_2026_BALLOT[0]?.points ?? 1
  return HEISMAN_2026_BALLOT.map((h, idx) => {
    const teamInfo = dir.get(h.teamId)
    const team = teamInfo?.team ?? {
      id: h.teamId,
      abbr: h.teamAbbr,
      name: h.teamName,
      logo: `https://a.espncdn.com/i/teamlogos/ncaa/500/${h.teamId}.png`,
      color: h.teamColor,
    }
    return {
      player: {
        id: h.id,
        name: h.name,
        jersey: h.jersey,
        position: h.position,
        headshot: `https://a.espncdn.com/i/headshots/college-football/players/full/${h.id}.png`,
        displayValue: `${h.points.toLocaleString()} pts`,
        value: h.points,
        team,
      },
      teamInfo,
      score: h.points,
      index: Math.max(8, Math.round((h.points / maxPts) * 100)),
      stats: h.stats.map((st, sIdx) => ({ ...st, rank: sIdx + 1 })),
      voteLine: `${h.points.toLocaleString()} pts · ${h.firstPlaceVotes} 1st-pl${idx === 0 ? ' (96.4% ballots)' : ''}`,
    }
  })
}

const STAT_SHORT: Record<string, string> = {
  passingYards: 'PASS YDS',
  passingTouchdowns: 'PASS TD',
  quarterbackRating: 'RTG',
  rushingYards: 'RUSH YDS',
  rushingTouchdowns: 'RUSH TD',
  receivingYards: 'REC YDS',
  receivingTouchdowns: 'REC TD',
  receptions: 'REC',
}

function statPoints(catName: string, value: number, rank: number): number {
  const rankBonus = rank === 1 ? 4 : rank === 2 ? 2.5 : rank === 3 ? 1.5 : 0
  switch (catName) {
    case 'passingYards': return (value / 4500) * 28 + rankBonus
    case 'passingTouchdowns': return (value / 38) * 32 + rankBonus
    case 'quarterbackRating': return Math.max(0, (value - 80) / 35) * 18 + rankBonus * 0.7
    case 'rushingYards': return (value / 1500) * 28 + rankBonus
    case 'rushingTouchdowns': return (value / 16) * 24 + rankBonus
    case 'receivingYards': return (value / 1500) * 30 + rankBonus
    case 'receivingTouchdowns': return (value / 14) * 26 + rankBonus
    case 'receptions': return (value / 115) * 8
    default: return 0
  }
}

function computeMvpRace(cats: LeaderCategory[], dir: Map<string, TeamInfo>): Candidate[] {
  const map = new Map<string, { player: LeaderEntry; raw: number; stats: Candidate['stats'] }>()

  for (const cat of cats) {
    if (!STAT_SHORT[cat.name]) continue
    cat.leaders.forEach((entry, idx) => {
      const rank = idx + 1
      const pts = statPoints(cat.name, entry.value, rank)
      if (pts <= 0) return
      const existing = map.get(entry.id)
      const statChip = { label: STAT_SHORT[cat.name], value: entry.displayValue, rank }
      if (existing) {
        existing.raw += pts
        existing.stats.push(statChip)
      } else {
        map.set(entry.id, { player: entry, raw: pts, stats: [statChip] })
      }
    })
  }

  const scored = [...map.values()].map(({ player, raw, stats }) => {
    const teamInfo = dir.get(player.team.id)
    const row = teamInfo?.row
    const games = row ? Math.max(1, row.wins + row.losses + row.ties) : 0
    const winPct = row ? (row.wins + row.ties * 0.5) / games : 0.5
    const seedBonus = row?.seed && row.seed <= 2 ? 0.1 : row?.seed && row.seed <= 4 ? 0.05 : 0
    const teamMult = 0.68 + winPct * 0.44 + seedBonus
    const score = raw * teamMult
    return {
      player,
      teamInfo,
      score,
      index: 0,
      stats: stats.sort((a, b) => a.rank - b.rank).slice(0, 3),
    }
  })

  scored.sort((a, b) => b.score - a.score)
  const top5 = scored.slice(0, 5)
  const maxScore = top5[0]?.score ?? 1
  for (const c of top5) {
    c.index = Math.round((c.score / maxScore) * 100)
  }
  return top5
}

function TrophyBadge({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 4 H17 V10 C17 13.3 14.8 15.8 12 15.8 C9.2 15.8 7 13.3 7 10 Z"
        fill={color}
        fillOpacity=".32"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M7 6 H4.5 C4.5 9.5 5.6 11.2 7.5 11.6 M17 6 H19.5 C19.5 9.5 18.4 11.2 16.5 11.6" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 15.8 V19.5 M8.5 19.5 H15.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function MvpRace({
  categories,
  dir,
  onCompare,
}: {
  categories: LeaderCategory[]
  dir: Map<string, TeamInfo>
  onCompare: (idA: string, idB: string, title?: string) => void
}) {
  const { league, isCfb } = useLeague()
  const [cfbMode, setCfbMode] = useState<'heisman' | 'index'>('heisman')
  const liveRace = useMemo(() => computeMvpRace(categories, dir), [categories, dir])
  const heismanRace = useMemo(() => buildHeismanCandidates(dir), [dir])
  const liveDeltas = useMemo(
    () => syncRankSnapshot(`${league}:mvp-race`, liveRace.map((c) => c.player.id)),
    [league, liveRace],
  )
  const heismanDeltas = useMemo(() => {
    const m = new Map<string, RankDelta>()
    HEISMAN_2026_BALLOT.forEach((h, idx) => {
      const d = makeRankDelta(h.prevRank, idx + 1, 'pre-champ wk')
      if (d) m.set(h.id, d)
    })
    return m
  }, [])

  const showHeismanOfficial = isCfb && cfbMode === 'heisman'
  const race = showHeismanOfficial ? heismanRace : liveRace
  if (race.length === 0) return null
  const activeDeltas = showHeismanOfficial ? heismanDeltas : liveDeltas

  const awardName = showHeismanOfficial
    ? '2026 Heisman Trophy'
    : isCfb
      ? 'Live CFB Stat Index'
      : 'MVP Race'

  const leader = race[0]
  const runnerUp = race[1]
  const contenders = race.slice(1)
  const leadColor = readableColor(leader.player.team.color)
  const leadRow = leader.teamInfo?.row

  return (
    <section
      className="card mvp-stage"
      style={{
        borderColor: `${leadColor}66`,
        background: `radial-gradient(circle at 12% 20%, ${leadColor}36, transparent 48%), linear-gradient(135deg, #171b24 0%, #11141a 100%)`,
      }}
    >
      <div className="mvp-head">
        <div className="mvp-title-row">
          <TrophyBadge color={leadColor} />
          <div>
            <span className="verdict-eyebrow" style={{ color: leadColor }}>
              {showHeismanOfficial
                ? 'Official Results · Awarded Dec 12, 2026'
                : isCfb
                  ? 'Live Postseason Stat Model'
                  : 'Live Award Tracker'}
            </span>
            <h2>{awardName}</h2>
          </div>
        </div>
        <div className="mvp-head-actions">
          {isCfb && (
            <div className="seg" role="group" aria-label="Switch CFB award view">
              <button
                type="button"
                className={cfbMode === 'heisman' ? 'on' : ''}
                onClick={() => setCfbMode('heisman')}
              >
                2026 Heisman
              </button>
              <button
                type="button"
                className={cfbMode === 'index' ? 'on' : ''}
                onClick={() => setCfbMode('index')}
              >
                Live Stat Index
              </button>
            </div>
          )}
          {runnerUp && (
            <button
              type="button"
              className="prof-outline-btn"
              onClick={() => onCompare(leader.player.id, runnerUp.player.id, `${awardName} · #1 vs #2`)}
            >
              ⇄ Compare #1 vs #2
            </button>
          )}
        </div>
      </div>

      <div className="mvp-layout">
        {/* #1 Frontrunner / Winner Hero */}
        <div
          className="mvp-frontrunner"
          style={{
            borderColor: `${leadColor}77`,
            background: `linear-gradient(140deg, ${leadColor}2e, #12151c 72%)`,
          }}
        >
          {leader.player.team.logo && (
            <img src={leader.player.team.logo} alt="" className="mvp-wm" aria-hidden="true" />
          )}
          <div className="mvp-fr-top">
            <div className="mvp-fr-badges">
              <span className="mvp-fr-pill" style={{ background: leadColor, color: '#07140e' }}>
                {showHeismanOfficial
                  ? '🏆 2026 HEISMAN WINNER'
                  : isCfb
                    ? '#1 LIVE STAT INDEX'
                    : '#1 FRONTRUNNER'}
              </span>
              {activeDeltas?.get(leader.player.id) && (() => {
                const d = activeDeltas.get(leader.player.id)!
                return (
                  <span className={`ldr-delta delta-${d.tone} num`} title={d.tip}>
                    {d.text}
                  </span>
                )
              })()}
            </div>
            {showHeismanOfficial && leader.voteLine ? (
              <span className="mvp-rec-pill num">{leader.voteLine}</span>
            ) : leadRow ? (
              <span className="mvp-rec-pill">
                {leadRow.wins}-{leadRow.losses}{leadRow.ties ? `-${leadRow.ties}` : ''}
                {leadRow.seed ? ` · #${leadRow.seed} ${leader.teamInfo?.conf}` : ''}
              </span>
            ) : null}
          </div>

          <div className="mvp-fr-body">
            <Link to={`/player/${leader.player.id}`} className="mvp-fr-portrait-wrap">
              <div
                className="sd-portrait"
                style={{
                  boxShadow: `0 0 0 3px ${leadColor}, 0 0 30px ${leadColor}66`,
                  background: `radial-gradient(circle at 50% 32%, ${leadColor}50, #0d1016 78%)`,
                }}
              >
                {leader.player.headshot ? (
                  <img src={leader.player.headshot} alt={leader.player.name} referrerPolicy="no-referrer" />
                ) : (
                  <span>{leader.player.jersey || leader.player.name.slice(0, 2)}</span>
                )}
              </div>
              {leader.player.team.logo && (
                <span className="sd-team-chip" style={{ borderColor: `${leadColor}88` }}>
                  <img src={leader.player.team.logo} alt={leader.player.team.abbr} width={18} height={18} />
                </span>
              )}
            </Link>

            <div className="mvp-fr-info">
              <Link to={`/player/${leader.player.id}`} className="mvp-fr-name">{leader.player.name}</Link>
              <small>
                {[leader.player.jersey && `#${leader.player.jersey}`, leader.player.position, leader.player.team.name]
                  .filter(Boolean)
                  .join(' · ')}
              </small>

              <div className="mvp-stat-chips">
                {leader.stats.map((s) => (
                  <div key={s.label} className="mvp-stat-chip">
                    <b className="num">{s.value}</b>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* #2 - #5 Finalists / Contenders */}
        <div className="mvp-contenders">
          {contenders.map((c, i) => {
            const col = readableColor(c.player.team.color)
            const row = c.teamInfo?.row
            const delta = activeDeltas?.get(c.player.id)
            return (
              <div key={c.player.id} className="mvp-row">
                <div className="mvp-rank-col">
                  <span className="mvp-rank num">#{i + 2}</span>
                  {delta && (
                    <span className={`ldr-delta delta-${delta.tone} num`} title={delta.tip}>
                      {delta.text}
                    </span>
                  )}
                </div>
                <Link to={`/player/${c.player.id}`} className="mvp-row-who">
                  <Avatar name={c.player.name} jersey={c.player.jersey} headshot={c.player.headshot} teamColor={col} />
                  <div className="mvp-row-text">
                    <div className="mvp-row-name-line">
                      <b>{c.player.name}</b>
                      <small>
                        {c.player.team.abbr}
                        {showHeismanOfficial && c.voteLine
                          ? ` · ${c.voteLine}`
                          : row
                            ? ` · ${row.wins}-${row.losses}`
                            : ''}
                      </small>
                    </div>
                    <div className="mvp-row-stats">
                      {c.stats.slice(0, 2).map((s) => (
                        <span key={s.label}><b>{s.value}</b> {s.label}</span>
                      ))}
                    </div>
                    <div className="mvp-index-bar" aria-hidden="true">
                      <span style={{ width: `${c.index}%`, background: col }} />
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  className="mvp-vs-btn"
                  title={`Open inline comparison: ${leader.player.name} vs ${c.player.name}`}
                  onClick={() => onCompare(leader.player.id, c.player.id, `${awardName} · #1 vs #${i + 2}`)}
                >
                  VS #1
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <p className="mvp-footnote">
        {showHeismanOfficial
          ? 'Official 92nd Heisman Trophy voting results announced Dec 12, 2026 (prior to bowl games & CFP Playoffs). Switch to Live Stat Index to view the ongoing postseason statistical formula.'
          : isCfb
            ? 'Live Stat Index: ranked purely from current FBS offensive stat production weighted by team win percentage (includes CFP & bowl games).'
            : 'Ranked live from offensive stat production across NFL leaderboards weighted by team win percentage and playoff seed.'}
      </p>
    </section>
  )
}
