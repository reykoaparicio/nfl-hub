import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { LeaderCategory, LeaderEntry } from '../../api'
import type { TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useLeague } from '../../lib/league'
import Avatar from '../game/Avatar'

interface Candidate {
  player: LeaderEntry
  teamInfo?: TeamInfo
  score: number
  index: number
  stats: { label: string; value: string; rank: number }[]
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
  const { isCfb } = useLeague()
  const race = useMemo(() => computeMvpRace(categories, dir), [categories, dir])
  if (race.length === 0) return null
  const awardName = isCfb ? 'Heisman Race' : 'MVP Race'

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
              {isCfb ? 'Live Heisman Tracker' : 'Live Award Tracker'}
            </span>
            <h2>{awardName}</h2>
          </div>
        </div>
        <div className="mvp-head-actions">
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
        {/* #1 Frontrunner Hero */}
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
            <span className="mvp-fr-pill" style={{ background: leadColor, color: '#07140e' }}>
              {isCfb ? '#1 HEISMAN FRONTRUNNER' : '#1 FRONTRUNNER'}
            </span>
            {leadRow && (
              <span className="mvp-rec-pill">
                {leadRow.wins}-{leadRow.losses}{leadRow.ties ? `-${leadRow.ties}` : ''}
                {leadRow.seed ? ` · #${leadRow.seed} ${leader.teamInfo?.conf}` : ''}
              </span>
            )}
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
                  <img src={leader.player.headshot} alt={leader.player.name} />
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

        {/* #2 - #5 Contenders */}
        <div className="mvp-contenders">
          {contenders.map((c, i) => {
            const col = readableColor(c.player.team.color)
            const row = c.teamInfo?.row
            return (
              <div key={c.player.id} className="mvp-row">
                <span className="mvp-rank num">#{i + 2}</span>
                <Link to={`/player/${c.player.id}`} className="mvp-row-who">
                  <Avatar name={c.player.name} jersey={c.player.jersey} headshot={c.player.headshot} teamColor={col} />
                  <div className="mvp-row-text">
                    <div className="mvp-row-name-line">
                      <b>{c.player.name}</b>
                      <small>
                        {c.player.team.abbr}
                        {row && ` · ${row.wins}-${row.losses}`}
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
        {isCfb
          ? 'Ranked live from FBS offensive production weighted by team win percentage and conference standing.'
          : 'Ranked live from offensive stat production across NFL leaderboards weighted by team win percentage and playoff seed.'}
      </p>
    </section>
  )
}
