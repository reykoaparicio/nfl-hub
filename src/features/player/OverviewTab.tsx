import { Link } from 'react-router-dom'
import type { GameLog, PlayerProfile } from '../../api'
import { readableColor } from '../../lib/color'
import { FANTASY_LABELS, fantasyFromLogRow, hasFantasyLog, useFantasyFormat } from '../../lib/fantasy'
import { useLeague } from '../../lib/league'
import GameLogTable from './GameLogTable'
import TrendChart from './TrendChart'

function isTopTen(rank: string): boolean {
  const m = /^(\d+)/.exec(rank.trim())
  return m != null && Number(m[1]) <= 10
}

export default function OverviewTab({ p, log }: { p: PlayerProfile; log?: GameLog }) {
  const { isCfb } = useLeague()
  const { format } = useFantasyFormat()
  const teamColor = readableColor(p.team?.color ?? '#555')
  const measurables = [p.height, p.weight].filter(Boolean).join(' / ')
  const recent = log?.games.slice(0, 5) ?? []
  const recentResults = recent.map((g) => g.result.trim().charAt(0).toUpperCase()).filter((r) => r === 'W' || r === 'L' || r === 'T')

  const fantasyAvg = (() => {
    if (!log || !log.games.length || !hasFantasyLog(log.names)) return null
    const vals = log.games
      .map((g) => fantasyFromLogRow(log.names, g.stats, format))
      .filter((v): v is number => v != null)
    if (!vals.length) return null
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
  })()

  const bio: [string, string][] = [
    ['Position', p.positionName || p.position],
    ['Height / Weight', measurables],
    ['Age', p.age != null ? `${p.age}` : ''],
    [isCfb ? 'Hometown' : 'Born', p.born],
    ...(isCfb ? [] : [['College', p.college] as [string, string]]),
    [isCfb ? 'Class' : 'Experience', p.experience],
    ['Draft', p.draft],
    ['Status', p.status],
  ]

  return (
    <div className="team-cols">
      <div>
        {p.summary.length > 0 && (
          <>
            <h2 className="section">{p.summaryTitle || 'Season'}</h2>
            <div className="tiles">
              {p.summary.map((s) => {
                const top = Boolean(s.rank && isTopTen(s.rank))
                return (
                  <div
                    className={`tile ${top ? 'tile-top' : ''}`}
                    key={s.label}
                    style={{ borderTopColor: teamColor }}
                  >
                    <b className="num">{s.value}</b>
                    <span>{s.label}</span>
                    {s.rank && <small className={top ? 'rank-hot' : ''}>{s.rank} in {isCfb ? 'FBS' : 'NFL'}</small>}
                  </div>
                )
              })}
              {fantasyAvg && (
                <div className="tile tile-fpts" style={{ borderTopColor: 'var(--accent)' }}>
                  <b className="num">{fantasyAvg}</b>
                  <span>{FANTASY_LABELS[format]} PPG</span>
                  <small>Fantasy avg</small>
                </div>
              )}
            </div>
          </>
        )}
        {log && log.games.length >= 2 && (
          <div style={{ marginTop: 14 }}>
            <TrendChart log={log} color={teamColor} />
          </div>
        )}
        {recent.length > 0 && log && (
          <>
            <div className="sec-row">
              <h2 className="section">Last 5 games</h2>
              {recentResults.length > 0 && (
                <div className="form-dots" aria-label="Recent game outcomes">
                  {recentResults.map((r, i) => (
                    <span key={i} className={`wl wl-${r}`}>{r}</span>
                  ))}
                </div>
              )}
            </div>
            <GameLogTable log={{ ...log, games: recent }} />
          </>
        )}
      </div>
      <div>
        <h2 className="section">Bio &amp; Vitals</h2>
        <div className="card bio">
          {p.team && (
            <div>
              <span>Team</span>
              <Link to={`/team/${p.team.id}`} className="bio-team">
                {p.team.logo && <img src={p.team.logo} alt="" width={18} height={18} />}
                <b>{p.team.name}</b>
              </Link>
            </div>
          )}
          {bio.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><span>{k}</span><b>{v}</b></div>
          ))}
        </div>
      </div>
    </div>
  )
}
