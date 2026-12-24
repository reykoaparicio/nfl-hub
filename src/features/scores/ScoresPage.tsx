import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Game, WeekRef } from '../../api'
import QueryState from '../../components/QueryState'
import { useTeamDirectory, type TeamInfo } from '../../hooks/useTeamDirectory'
import { dayLabel } from '../../lib/format'
import { useFollowedTeams } from '../../lib/follow'
import { DEFAULT_FILTERS, applyFilters, type Filters, type Scope } from '../../lib/filters'
import { useGamePicks } from '../../lib/picks'
import { unlockAchievement } from '../../lib/achievements'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import PulsePanel from '../pulse/PulsePanel'
import ControlsBar from './ControlsBar'
import GameCard from './GameCard'
import LeftRail from './LeftRail'
import MySquadCard from './MySquadCard'
import WeekPicker from './WeekPicker'
import { useScoreboard } from './useScoreboard'

function group(games: Game[], by: Filters['group'], dir: Map<string, TeamInfo>): [string, Game[]][] {
  const sorted = [...games].sort((a, b) => a.date.localeCompare(b.date))
  const out = new Map<string, Game[]>()
  for (const g of sorted) {
    const key = by === 'time' ? dayLabel(g.date) : dir.get(g.home.team.id)?.division ?? 'Other'
    out.set(key, [...(out.get(key) ?? []), g])
  }
  return [...out].sort(([a], [b]) => (by === 'division' ? a.localeCompare(b) : 0))
}

function scopeLabel(scope: Scope, dir: Map<string, TeamInfo>): string | null {
  switch (scope.kind) {
    case 'all': return null
    case 'mine': return 'My Teams'
    case 'prime': return 'Prime Time'
    case 'conf': return scope.conf
    case 'div': return scope.division
    case 'team': return dir.get(scope.teamId)?.team.name ?? 'Team'
  }
}

/** Synthesizes a realistic live Red Zone preview card when the slate has no live games. */
function makeLivePreview(base: Game): Game {
  const awayQ = base.away.linescores.length >= 3 ? base.away.linescores.slice(0, 3) : [7, 10, 3]
  const homeQ = base.home.linescores.length >= 3 ? base.home.linescores.slice(0, 3) : [7, 7, 10]
  const awayScore = awayQ.reduce((a, b) => a + b, 0)
  const homeScore = homeQ.reduce((a, b) => a + b, 0)
  return {
    ...base,
    state: 'in',
    statusText: 'Q3 · 4:18',
    away: { ...base.away, score: awayScore, linescores: awayQ, winner: false },
    home: { ...base.home, score: homeScore, linescores: homeQ, winner: false },
    situation: {
      downDistance: `2nd & 6 at ${base.home.team.abbr} 14`,
      possessionTeamId: base.away.team.id,
      redZone: true,
      down: 2,
      distance: 6,
      yardsToEndzone: 14,
    },
  }
}

export default function ScoresPage() {
  const [params] = useSearchParams()
  const [week, setWeek] = useState<WeekRef>()
  const [demoLive, setDemoLive] = useState(false)
  const [showSeasonPicks, setShowSeasonPicks] = useState(false)
  const [filters, setFilters] = useState<Filters>(() => {
    const teamId = params.get('team')
    return teamId ? { ...DEFAULT_FILTERS, scope: { kind: 'team', teamId } } : DEFAULT_FILTERS
  })
  const query = useScoreboard(week)
  const { dir } = useTeamDirectory()
  const { ids: followed } = useFollowedTeams()
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const { picks, seasonStats, recordResolved, clearGames } = useGamePicks(user?.uid)
  const favTeamInfo = prefs.favoriteTeamId ? dir.get(prefs.favoriteTeamId) : undefined

  // Keyboard shortcuts: Left / Right arrows jump between NFL weeks when not typing in an input.
  useEffect(() => {
    const weeks = query.data?.weeks
    const cur = query.data?.current
    if (!weeks || !cur) return
    const idx = weeks.findIndex((w) => w.seasonType === cur.seasonType && w.week === cur.week)
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      const tag = el?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowLeft' && idx > 0) setWeek(weeks[idx - 1])
      else if (e.key === 'ArrowRight' && idx >= 0 && idx < weeks.length - 1) setWeek(weeks[idx + 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [query.data])

  const games = query.data?.games
  const curWeekLabel = query.data?.current.label ?? ''

  // Record resolved Pick'em outcomes into Season Tracker & check accuracy achievements
  useEffect(() => {
    if (!games || !curWeekLabel) return
    const resolved: { gameId: string; weekLabel: string; won: boolean; date: string }[] = []
    let wkWon = 0
    for (const g of games) {
      const p = picks[g.id]
      if (!p || g.state !== 'post') continue
      const winnerId = g.home.winner ? g.home.team.id : g.away.winner ? g.away.team.id : null
      if (!winnerId) continue
      const won = p === winnerId
      if (won) wkWon++
      resolved.push({ gameId: g.id, weekLabel: curWeekLabel, won, date: g.date })
    }
    if (resolved.length > 0) recordResolved(resolved)
    if (wkWon >= 10) unlockAchievement(user?.uid, 'pickem_ten_week', `${wkWon} wins in ${curWeekLabel}`)
  }, [games, curWeekLabel, picks, recordResolved, user?.uid])

  useEffect(() => {
    if (seasonStats.total >= 10 && seasonStats.pct != null && seasonStats.pct >= 70) {
      unlockAchievement(user?.uid, 'pickem_sharpshooter', `${seasonStats.won}-${seasonStats.lost} (${seasonStats.pct}%)`)
    }
  }, [seasonStats.total, seasonStats.pct, seasonStats.won, seasonStats.lost, user?.uid])
  const visible = useMemo(
    () => (games ? applyFilters(games, filters, dir, followed) : []),
    [games, filters, dir, followed],
  )
  const networks = useMemo(() => [...new Set((games ?? []).flatMap((g) => g.networks))].sort(), [games])
  const liveCount = (games ?? []).filter((g) => g.state === 'in').length

  const previewGame = useMemo(() => {
    if (!demoLive || liveCount > 0 || visible.length === 0) return null
    return makeLivePreview(visible[0])
  }, [demoLive, liveCount, visible])

  const activeScope = scopeLabel(filters.scope, dir)
  const hasActiveFilters = Boolean(activeScope || filters.network || filters.live)

  const weekPickStats = useMemo(() => {
    let won = 0
    let lost = 0
    let pending = 0
    let preCount = 0
    const ids: string[] = []
    for (const g of games ?? []) {
      if (g.state === 'pre') preCount++
      const p = picks[g.id]
      if (!p) continue
      ids.push(g.id)
      if (g.state === 'post') {
        const winnerId = g.home.winner ? g.home.team.id : g.away.winner ? g.away.team.id : null
        if (winnerId === p) won++
        else if (winnerId) lost++
      } else {
        pending++
      }
    }
    return { won, lost, pending, total: ids.length, preCount, ids }
  }, [games, picks])

  return (
    <div className="home">
      <LeftRail scope={filters.scope} onScope={(scope) => setFilters({ ...filters, scope })} dir={dir} />

      <section className="feed">
        <QueryState query={query} what="scores" variant="scores">
          {(data) => {
            const idx = data.weeks.findIndex(
              (w) => w.seasonType === data.current.seasonType && w.week === data.current.week,
            )
            const finalN = data.games.filter((g) => g.state === 'post').length
            const preN = data.games.filter((g) => g.state === 'pre').length
            const parts = [
              `${data.games.length} ${data.games.length === 1 ? 'game' : 'games'}`,
              liveCount > 0 ? `${liveCount} Live` : null,
              finalN > 0 ? `${finalN} Final` : null,
              preN > 0 ? `${preN} Upcoming` : null,
            ].filter(Boolean)
            return (
              <>
                <WeekPicker
                  weeks={data.weeks}
                  index={idx}
                  onSelect={setWeek}
                  canReset={Boolean(week)}
                  onReset={() => setWeek(undefined)}
                  summary={parts.join(' · ')}
                />
                {favTeamInfo && <MySquadCard info={favTeamInfo} games={data.games} />}
                <ControlsBar
                  filters={filters}
                  onChange={setFilters}
                  liveCount={liveCount}
                  networks={networks}
                  demoLive={demoLive}
                  onToggleDemoLive={() => setDemoLive((v) => !v)}
                />

                {hasActiveFilters && (
                  <div className="active-filters" role="status" aria-label="Active filters">
                    {activeScope && (
                      <button
                        type="button"
                        className="af-chip"
                        title={`Currently filtering slate to ${activeScope}. Click to show all games.`}
                        onClick={() => setFilters({ ...filters, scope: { kind: 'all' } })}
                      >
                        <span className="af-dot" aria-hidden="true" />
                        Slice: <b>{activeScope}</b> <span aria-hidden="true">×</span>
                      </button>
                    )}
                    {filters.network && (
                      <button
                        type="button"
                        className="af-chip"
                        title={`Filtering to ${filters.network} broadcasts. Click to clear.`}
                        onClick={() => setFilters({ ...filters, network: null })}
                      >
                        Network: <b>{filters.network}</b> <span aria-hidden="true">×</span>
                      </button>
                    )}
                    {filters.live && (
                      <button
                        type="button"
                        className="af-chip"
                        title="Showing live games only. Click to clear."
                        onClick={() => setFilters({ ...filters, live: false })}
                      >
                        <b>Live only</b> <span aria-hidden="true">×</span>
                      </button>
                    )}
                    <span className="af-count">
                      Showing {visible.length} of {data.games.length} {data.games.length === 1 ? 'game' : 'games'}
                    </span>
                  </div>
                )}

                {(weekPickStats.total > 0 || weekPickStats.preCount > 0 || seasonStats.total > 0) && (
                  <div className="pickem-wrap">
                    <div className="pickem-bar">
                      <b>Weekly Pick&apos;em</b>
                      {weekPickStats.total > 0 ? (
                        <>
                          <span className="pickem-rec">
                            <span className="pk-w">{weekPickStats.won}W</span>
                            {' – '}
                            <span className="pk-l">{weekPickStats.lost}L</span>
                            {weekPickStats.pending > 0 && <small> · {weekPickStats.pending} pending</small>}
                          </span>
                          <span className="pickem-cue">
                            {user ? '✓ Synced · Locks at kickoff' : '✓ Saved locally · Locks at kickoff'}
                          </span>
                        </>
                      ) : (
                        <span className="pickem-hint">
                          Tap Pick winner on any upcoming game · {user ? 'Synced to account' : 'Saved locally'} · Locks at kickoff.
                        </span>
                      )}

                      {seasonStats.total > 0 && (
                        <button
                          type="button"
                          className={`pickem-season-pill ${showSeasonPicks ? 'on' : ''}`}
                          onClick={() => setShowSeasonPicks((v) => !v)}
                        >
                          Season: <b className="num">{seasonStats.won}–{seasonStats.lost}</b> ({seasonStats.pct}%) {showSeasonPicks ? '▴' : '▾'}
                        </button>
                      )}

                      {weekPickStats.total > 0 && (
                        <button
                          type="button"
                          className="linklike pickem-clear"
                          onClick={() => clearGames(weekPickStats.ids)}
                        >
                          Clear week
                        </button>
                      )}
                    </div>

                    {showSeasonPicks && seasonStats.total > 0 && (
                      <div className="card pickem-season-drawer">
                        <div className="psd-top">
                          <div>
                            <span className="pv-eyebrow">SEASON-LONG PICK&apos;EM TRACKER</span>
                            <div className="psd-nums">
                              <b className="num">{seasonStats.won}–{seasonStats.lost}</b>
                              <span className="psd-pct num">{seasonStats.pct}% accuracy</span>
                              {seasonStats.bestWeek && (
                                <span className="psd-best">
                                  ★ Best: {seasonStats.bestWeek.weekLabel} ({seasonStats.bestWeek.won}–{seasonStats.bestWeek.lost})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="psd-weeks">
                          {seasonStats.weeks.map((w) => {
                            const tot = w.won + w.lost
                            const wPct = tot > 0 ? Math.round((w.won / tot) * 100) : 0
                            return (
                              <div key={w.weekLabel} className="psd-wk-chip">
                                <small>{w.weekLabel}</small>
                                <b className="num">
                                  <span className="pk-w">{w.won}</span>–<span className="pk-l">{w.lost}</span>
                                </b>
                                <span className="num">{wPct}%</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {previewGame && (
                  <section>
                    <h2 className="section live-preview-h">
                      <span className="live-dot green" /> Live Preview (Simulated Red Zone)
                    </h2>
                    <div className="grid solo">
                      <GameCard game={previewGame} isDemo />
                    </div>
                  </section>
                )}

                {group(visible, filters.group, dir).map(([title, gs]) => (
                  <section key={title}>
                    <h2 className="section">{title}</h2>
                    <div className={`grid ${gs.length === 1 ? 'solo' : ''}`}>{gs.map((g) => <GameCard key={g.id} game={g} />)}</div>
                  </section>
                ))}
                {visible.length === 0 && (
                  <p className="msg">
                    No games match.{' '}
                    <button type="button" className="linklike" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button>
                  </p>
                )}
              </>
            )
          }}
        </QueryState>
      </section>

      <PulsePanel visibleGames={visible} />
    </div>
  )
}
