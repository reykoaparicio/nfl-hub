import { useEffect, useMemo, useRef, useState } from 'react'
import { readableColor } from '../../lib/color'
import { exportSeasonSlabPng } from '../../lib/exportCard'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import type { BuildPositionMeta } from './buildPlayerData'
import {
  advancePlayoffRound,
  applyPlayoffQ4Choice,
  applySeasonChoice,
  evaluateBestSeason,
  getPlayoffLiveTotals,
  getSeasonStatBoxes,
  initSingleSeason,
  skipCurrentPlayoffGame,
  tickOneGame,
  tickPlayoffQuarter,
  type SimTeam,
  type SingleSeasonState,
} from './careerSimEngine'
import { copyShareText, useGamesStats } from './gameData'
import { ovrToGrade } from './historicPlayers'

interface Props {
  posMeta: BuildPositionMeta
  playerName: string
  baseAttrs: number[]
  sourcePlayers: string[]
  allTeams: SimTeam[]
  onBackToCard: () => void
  onNewPlayer: () => void
}

const NFL_PLAYOFF_STAGES: { key: 'WC' | 'DIV' | 'CONF' | 'SB'; name: string }[] = [
  { key: 'WC', name: 'Wild Card' },
  { key: 'DIV', name: 'Divisional' },
  { key: 'CONF', name: 'Conf. Champ' },
  { key: 'SB', name: 'Super Bowl' },
]

const CFB_PLAYOFF_STAGES: { key: 'WC' | 'DIV' | 'CONF' | 'SB'; name: string }[] = [
  { key: 'WC', name: 'First Round' },
  { key: 'DIV', name: 'Quarterfinals' },
  { key: 'CONF', name: 'Semifinals' },
  { key: 'SB', name: 'National Title' },
]

export default function PlayerCareerSim({
  posMeta,
  playerName,
  baseAttrs,
  sourcePlayers,
  allTeams,
  onBackToCard,
  onNewPlayer,
}: Props) {
  const { league, isCfb } = useLeague()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()
  const [sim, setSim] = useState<SingleSeasonState>(() =>
    initSingleSeason(posMeta.id, playerName, posMeta.traits, baseAttrs, sourcePlayers, allTeams, league),
  )
  const playoffStages = isCfb ? CFB_PLAYOFF_STAGES : NFL_PLAYOFF_STAGES
  const [showLog, setShowLog] = useState(false)
  const [showAllBest, setShowAllBest] = useState(false)
  const [copied, setCopied] = useState(false)
  const [activeTraitIdx, setActiveTraitIdx] = useState<number | null>(null)
  const [prevBest, setPrevBest] = useState(stats.buildBestSeason)
  const recordedRef = useRef(false)

  const isRegSimming =
    sim.phase === 'sim_1_5' ||
    sim.phase === 'sim_6_11' ||
    sim.phase === 'sim_13_17'
  const po = sim.activePlayoff
  const isPlayoffTicking = Boolean(
    sim.phase === 'playoff_live' && po && !po.awaitingCall && !po.finished,
  )
  const done = sim.phase === 'complete'

  // Slower, readable regular-season ticker (820ms/week so every game & stat line is easy to follow)
  useEffect(() => {
    if (!isRegSimming) return
    const t = window.setTimeout(() => {
      setSim((cur) => tickOneGame(cur))
    }, 820)
    return () => window.clearTimeout(t)
  }, [isRegSimming, sim.games.length])

  // Slower, dramatic Playoff Game Clock ticking drive-by-drive (1,250ms per broadcast beat)
  useEffect(() => {
    if (!isPlayoffTicking) return
    const delay = po && po.beatIdx === 0 ? 1000 : 1250
    const t = window.setTimeout(() => {
      setSim((cur) => tickPlayoffQuarter(cur))
    }, delay)
    return () => window.clearTimeout(t)
  }, [isPlayoffTicking, po])

  const finalEval = useMemo(() => (done ? evaluateBestSeason(sim) : null), [done, sim])
  const statBoxes = useMemo(() => getSeasonStatBoxes(sim), [sim])
  const isNewBest = Boolean(done && finalEval && finalEval.ranking.score > prevBest)

  // Persist rings & personal best season score once when season completes
  useEffect(() => {
    if (!done || !finalEval || recordedRef.current) return
    recordedRef.current = true
    const patch: Partial<typeof stats> = {}
    if (sim.madePlayoffs) {
      unlockAchievement(user?.uid, 'build_playoffs')
    }
    if (sim.regWins === 17 && sim.regLosses === 0) {
      unlockAchievement(user?.uid, 'build_undefeated_reg')
    }
    if (sim.wonSuperBowl) {
      patch.buildRings = stats.buildRings + 1
      unlockAchievement(user?.uid, 'build_champ')
    }
    if (finalEval.awards.some((a) => /MVP|Heisman|Player of the Year|Biletnikoff|Doak Walker|Nagurski/i.test(a.label))) {
      unlockAchievement(user?.uid, 'build_mvp')
    }
    if (finalEval.awards.some((a) => a.category === 'milestone')) {
      unlockAchievement(user?.uid, 'build_triple_crown')
    }
    if (finalEval.ranking.allTimeRank <= 5) {
      unlockAchievement(user?.uid, 'build_top5_alltime', `#${finalEval.ranking.allTimeRank} All-Time ${posMeta.id} Season`)
    }
    if (finalEval.ranking.allTimeRank === 1) {
      unlockAchievement(user?.uid, 'build_goat')
    }
    if (finalEval.ranking.score > stats.buildBestSeason) {
      patch.buildBestSeason = finalEval.ranking.score
    }
    if (Object.keys(patch).length > 0) updateStats(patch)
  }, [done, finalEval, posMeta.id, sim.madePlayoffs, sim.regLosses, sim.regWins, sim.wonSuperBowl, stats.buildRings, stats.buildBestSeason, updateStats, user?.uid])

  const handleChoose = (choiceId: string) => {
    setSim((cur) => applySeasonChoice(cur, choiceId))
  }

  const handleSkipReg = () => {
    setSim((cur) => {
      let next = cur
      let guard = 0
      while (
        (next.phase === 'sim_1_5' ||
          next.phase === 'sim_6_11' ||
          next.phase === 'sim_13_17') &&
        guard < 20
      ) {
        next = tickOneGame(next)
        guard++
      }
      return next
    })
  }

  const handleReplay = () => {
    recordedRef.current = false
    setPrevBest(stats.buildBestSeason)
    setShowLog(false)
    setShowAllBest(false)
    setActiveTraitIdx(null)
    setCopied(false)
    setSim(initSingleSeason(posMeta.id, playerName, posMeta.traits, baseAttrs, sourcePlayers, allTeams, league))
  }

  const handleDownloadSlab = () => {
    if (!finalEval) return
    exportSeasonSlabPng({
      league,
      playerName: sim.playerName,
      posTitle: posMeta.title,
      posId: posMeta.id,
      teamName: sim.team?.name ?? (isCfb ? 'CFB' : 'NFL'),
      teamAbbr: sim.team?.abbr ?? posMeta.id,
      teamColor: teamAccent,
      record: `${sim.regWins}-${sim.regLosses}`,
      playoffFinish: sim.playoffFinish,
      tierLabel: finalEval.ranking.tierLabel,
      score: finalEval.ranking.score,
      nflRank: finalEval.ranking.nflSeasonRank,
      allTimeRank: finalEval.ranking.allTimeRank,
      ovr: sim.ovr,
      awards: finalEval.awards.map((a) => a.label),
      stats: statBoxes.map((b) => ({ label: b.label, value: b.value })),
      traits: sim.traits.map((t, i) => ({
        short: t.short,
        label: t.label,
        score: sim.scores[i] ?? 80,
        source: sim.sourcePlayers[i] ?? (isCfb ? 'CFB Star' : 'NFL Star'),
      })),
      bestTraitLabel: `${finalEval.biggestStrength.label} (${finalEval.biggestStrength.score})`,
      weakTraitLabel: `${finalEval.weakestLink.label} (${finalEval.weakestLink.score})`,
    })
    unlockAchievement(user?.uid, 'build_slab_export')
  }

  const handleShare = async () => {
    if (!finalEval) return
    const statStr = statBoxes.map((b) => `${b.label}: ${b.value}`).join(' · ')
    const awardStr = finalEval.awards.map((a) => a.label).join(', ')
    const text = [
      `${sim.playerName} (${posMeta.id} · ${sim.ovr.toFixed(1)} OVR) — ${sim.team?.name ?? (isCfb ? 'CFB' : 'NFL')}`,
      `This Season: #${finalEval.ranking.nflSeasonRank} ${isCfb ? 'CFB' : 'NFL'} ${posMeta.id} · All-Time Rank: #${finalEval.ranking.allTimeRank} (Score ${finalEval.ranking.score})`,
      `Record: ${sim.regWins}–${sim.regLosses} · ${sim.playoffFinish}`,
      statStr,
      awardStr ? `Accomplishments: ${awardStr}` : '',
    ].filter(Boolean).join('\n')
    const ok = await copyShareText(text)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const regGames = sim.games.filter((g) => g.stage === 'regular')
  const playoffGames = sim.games.filter((g) => g.stage === 'playoff')
  const playoffByLabel = new Map(playoffGames.map((g) => [g.label, g]))
  const latestGame = sim.games[sim.games.length - 1] ?? null
  const teamAccent = readableColor(sim.team?.color || posMeta.accent)
  const grade = ovrToGrade(sim.ovr)
  const bug = sim.pendingDecision?.scorebug

  const statusTag =
    sim.phase === 'week6_adjust' ? 'WEEK 6 · STRATEGY DECISION'
      : sim.phase === 'week12_primetime' ? (isCfb ? 'WEEK 12 · SATURDAY NIGHT PRIMETIME' : 'WEEK 12 · SUNDAY NIGHT FOOTBALL')
        : sim.phase === 'playoff_live' && po ? `${isCfb ? 'CFP PLAYOFFS' : 'NFL PLAYOFFS'} · ${po.stageTitle}`
          : done ? 'SEASON FINAL'
            : `WEEK ${Math.min(17, regGames.length + 1)} OF 17`

  // Focused 6-row window of Greatest Seasons Ever (centered around YOU if in Top 10, or Top 5 + pinned row below)
  const visibleLadder = useMemo(() => {
    if (!finalEval) return []
    const all = finalEval.ranking.ladder
    if (showAllBest || all.length <= 6) return all
    if (!finalEval.ranking.inAllTimeTop) return all.slice(0, 5)
    const meIdx = all.findIndex((r) => r.isUser)
    const start = Math.max(0, Math.min(meIdx - 2, all.length - 6))
    return all.slice(start, start + 6)
  }, [finalEval, showAllBest])

  // Step 0 (Preseason Team Selection)
  if (sim.phase === 'pick_team' && sim.pendingDecision) {
    return (
      <div className="bs-shell">
        <div className="g-toolbar">
          <div className="g-hud">
            <button type="button" className="prof-outline-btn" onClick={onBackToCard}>
              ‹ Back to player card
            </button>
            <span className="g-pill">
              <b>{sim.playerName}</b> · {posMeta.id}
            </span>
            <span className={`grade-chip grade-${grade.tier}`}>
              {grade.grade} <small className="num">{sim.ovr.toFixed(1)}</small>
            </span>
          </div>
          <div className="g-hud">
            <button type="button" className="prof-outline-btn" onClick={onNewPlayer}>
              Build new {posMeta.id}
            </button>
          </div>
        </div>

        <div className="card bs-decision cat-team">
          <div className="bs-dec-head">
            <span className="games-eyebrow">{sim.pendingDecision.eyebrow}</span>
            <h3>{sim.pendingDecision.title}</h3>
            <p>{sim.pendingDecision.prompt}</p>
          </div>

          <div className="bs-choices">
            {sim.pendingDecision.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="bs-choice"
                onClick={() => handleChoose(ch.id)}
              >
                <div className="bs-ch-top">
                  <span className="bs-ch-tag">{ch.tag}</span>
                  {ch.teamPreview?.logo && (
                    <img src={ch.teamPreview.logo} alt={ch.teamPreview.abbr} width={28} height={28} className="bs-ch-logo" />
                  )}
                </div>
                <b>{ch.label}</b>
                <p>{ch.detail}</p>
                <span className={`bs-ch-badge ${ch.badgeTone ? `tone-${ch.badgeTone}` : ''}`}>{ch.badge}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Live Playoff Scoreboard derived values (real clock + quarter totals)
  const poLive = po ? getPlayoffLiveTotals(po) : null
  const poUsLive = poLive?.usTotal ?? 0
  const poOppLive = poLive?.oppTotal ?? 0
  const poClockLabel = po && poLive
    ? po.finished
      ? (po.ot ? 'FINAL / OT' : 'FINAL')
      : po.awaitingCall
        ? `Q${po.awaitingCall.quarter} · ${po.awaitingCall.clock} · PLAY CALL`
        : po.beatIdx === 0
          ? 'Q1 · 15:00 · KICKOFF'
          : poLive.currentQuarter === 2 && poLive.currentClock === '0:00'
            ? 'HALFTIME'
            : poLive.currentQuarter === 5
              ? `OT · ${poLive.currentClock}`
              : `Q${poLive.currentQuarter} · ${poLive.currentClock}`
    : ''
  const poFeedNewest = po ? po.beats.slice(0, po.beatIdx).slice(-5).reverse() : []

  const nextRoundLabel = po
    ? !po.won || po.stage === 'SB'
      ? 'See Final Season & Best Season Rank →'
      : po.stage === 'WC'
        ? (isCfb ? 'Advance to CFP Quarterfinal →' : 'Advance to Divisional Round →')
        : po.stage === 'DIV'
          ? (isCfb ? 'Advance to CFP Semifinal →' : 'Advance to Conf. Championship →')
          : (isCfb ? 'Play the National Championship →' : 'Play the Super Bowl →')
    : ''

  const renderPlayoffBracket = () => (
    <div className="card sim-section">
      <div className="sim-sec-head">
        <h3 className="sim-h">{isCfb ? 'College Football Playoff' : 'NFL Playoffs'}</h3>
        <small className="sim-po-summary">
          {sim.seed ? `#${sim.seed} Seed · ` : ''}
          {sim.playoffWins}–{sim.playoffLosses} Postseason
        </small>
      </div>
      <div className="sim-po-track">
        {playoffStages.map((st) => {
          const g = playoffByLabel.get(st.key)
          const isCurrent = Boolean(po && po.stage === st.key && !po.finished)
          const isBye = st.key === 'WC' && sim.seed === 1 && !g && !isCurrent
          return (
            <div
              key={st.key}
              className={`sim-po-card ${st.key === 'SB' ? 'sb' : ''} ${
                isCurrent ? 'live-round' : g ? (g.won ? 'w' : 'l') : isBye ? 'bye' : 'locked'
              }`}
            >
              <div className="sim-po-head">
                <span className="sim-stage-tag">{st.name}</span>
                {isCurrent && <span className="sim-po-pill live-pill">LIVE</span>}
                {!isCurrent && g && <span className={`sim-po-pill ${g.won ? 'w' : 'l'}`}>{g.won ? 'WIN' : 'LOSS'}</span>}
                {isBye && <span className="sim-po-pill bye">BYE</span>}
                {!isCurrent && !g && !isBye && <span className="sim-po-pill locked">—</span>}
              </div>
              {isCurrent && po ? (
                <div className="sim-po-match">
                  {po.opponent.logo && <img src={po.opponent.logo} alt={po.opponent.abbr} width={30} height={30} />}
                  <div className="sim-po-opp">
                    <small>vs {po.opponent.name}</small>
                    <div className="sim-score num">
                      <span>{poUsLive}</span>
                      <span className="sim-sc-sep">–</span>
                      <span>{poOppLive}</span>
                    </div>
                  </div>
                </div>
              ) : g ? (
                <>
                  <div className="sim-po-match">
                    {g.opponent.logo && <img src={g.opponent.logo} alt={g.opponent.abbr} width={30} height={30} />}
                    <div className="sim-po-opp">
                      <small>vs {g.opponent.name}</small>
                      <div className="sim-score num">
                        <span>{g.usScore}</span>
                        <span className="sim-sc-sep">–</span>
                        <span>{g.oppScore}</span>
                        {g.ot && <em>OT</em>}
                      </div>
                    </div>
                  </div>
                  <div className="sim-mvp-line">{g.playerLine}</div>
                </>
              ) : isBye ? (
                <div className="sim-po-bye-body">
                  <b>{isCfb ? 'Top-4 Seed First-Round Bye' : '#1 Seed First-Round Bye'}</b>
                  <small>{isCfb ? 'Automatic advance to CFP Quarterfinal' : 'Automatic advance to Divisional'}</small>
                </div>
              ) : (
                <div className="sim-po-locked-body">
                  <span className="sim-lock-icon">🔒</span>
                  <small>{done ? 'Not reached' : 'Upcoming'}</small>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="bs-shell">
      {/* 1. Single Clean Season Header */}
      <div
        className={`card bs-hero ${done && sim.wonSuperBowl ? 'champ' : ''}`}
        style={{
          borderColor: done && sim.wonSuperBowl ? '#f5c54299' : `${teamAccent}66`,
          background: `radial-gradient(circle at 8% 0%, ${done && sim.wonSuperBowl ? 'rgba(245,197,66,.22)' : `${teamAccent}24`}, transparent 52%), var(--card)`,
        }}
      >
        <div className="bs-hero-top">
          <div className="bs-id">
            <div className="bs-logo" style={{ borderColor: `${teamAccent}88` }}>
              {sim.team?.logo ? (
                <img src={sim.team.logo} alt={sim.team.abbr} width={42} height={42} />
              ) : (
                <b>{sim.team?.abbr ?? posMeta.id}</b>
              )}
            </div>
            <div className="bs-id-txt">
              <span className="games-eyebrow">
                {statusTag}{sim.team ? ` · ${sim.team.name.toUpperCase()}` : ''}
              </span>
              <div className="bs-title-row">
                <h2>{sim.playerName}</h2>
                <span className="bs-rec num">{sim.regWins}–{sim.regLosses}</span>
                {done && (
                  <span className={`sim-outcome-pill ${sim.wonSuperBowl ? 'champ' : sim.madePlayoffs ? 'live' : 'out'}`}>
                    {sim.playoffFinish}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="bs-actions">
            {done && finalEval && (
              <span className="cs-live-rank">
                <b className="num">#{finalEval.ranking.nflSeasonRank}</b>
                <small>{isCfb ? 'CFB' : 'NFL'} {posMeta.id}</small>
              </span>
            )}
            <span className={`grade-chip grade-${grade.tier}`}>
              {grade.grade} <small className="num">{sim.ovr.toFixed(1)}</small>
            </span>
            <button type="button" className="prof-outline-btn" onClick={onBackToCard}>
              ‹ Player card
            </button>
            <button type="button" className="signin-btn" onClick={onNewPlayer}>
              Build new {posMeta.id}
            </button>
          </div>
        </div>

        {/* 17-Game Progress Barcode */}
        <div className="bs-bar-wrap">
          <div className="sim-barcode" aria-label="17-game regular season progress">
            {Array.from({ length: 17 }).map((_, i) => {
              const g = regGames[i]
              return (
                <span
                  key={i}
                  className={`sim-bar ${g ? (g.won ? 'w' : 'l') : ''}`}
                  title={g ? `Wk ${g.week} vs ${g.opponent.abbr}: ${g.won ? 'W' : 'L'} ${g.usScore}–${g.oppScore}` : `Week ${i + 1}`}
                />
              )
            })}
          </div>
        </div>

        {/* Live 6-Stat Season Totals */}
        {regGames.length > 0 && (
          <div className="bs-stats-grid">
            {statBoxes.map((b) => (
              <div key={b.label} className={`bs-stat-box ${b.accent ? 'accent' : ''}`}>
                <small>{b.label}</small>
                <b className="num">{b.value}</b>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Regular Season Midseason Decision */}
      {sim.pendingDecision && (
        <div className={`card bs-decision cat-${sim.pendingDecision.category}`}>
          {bug && (
            <div className="bs-scorebug">
              <span className="bs-sb-stage">{bug.stage}</span>
              <div className="bs-sb-match">
                <span className="bs-sb-team">
                  {sim.team?.logo && <img src={sim.team.logo} alt="" width={22} height={22} />}
                  <b>{sim.team?.abbr}</b>
                  <em className="num">{bug.usScore}</em>
                </span>
                <span className="bs-sb-vs">VS</span>
                <span className="bs-sb-team">
                  <em className="num">{bug.oppScore}</em>
                  <b>{bug.opponent.abbr}</b>
                  {bug.opponent.logo && <img src={bug.opponent.logo} alt="" width={22} height={22} />}
                </span>
              </div>
              <span className="bs-sb-clock num">{bug.clock} · {bug.situation}</span>
            </div>
          )}

          <div className="bs-dec-head">
            <span className="games-eyebrow">{sim.pendingDecision.eyebrow}</span>
            <h3>{sim.pendingDecision.title}</h3>
            <p>{sim.pendingDecision.prompt}</p>
          </div>

          <div className="bs-choices">
            {sim.pendingDecision.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="bs-choice"
                onClick={() => handleChoose(ch.id)}
              >
                <div className="bs-ch-top">
                  <span className="bs-ch-tag">{ch.tag}</span>
                  {ch.teamPreview?.logo && (
                    <img src={ch.teamPreview.logo} alt={ch.teamPreview.abbr} width={26} height={26} className="bs-ch-logo" />
                  )}
                </div>
                <b>{ch.label}</b>
                <p>{ch.detail}</p>
                <span className={`bs-ch-badge ${ch.badgeTone ? `tone-${ch.badgeTone}` : ''}`}>{ch.badge}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. Regular Season Paced Ticker */}
      {isRegSimming && (
        <div className="card bs-ticker-card">
          <div className="bs-tick-top">
            <span className="bs-live-dot">
              <i /> SIMULATING · WEEK {Math.min(17, regGames.length + 1)} OF 17
            </span>
            <button type="button" className="prof-outline-btn" onClick={handleSkipReg}>
              Jump to next decision ››
            </button>
          </div>

          {sim.lastFlash && (
            <div className={`bs-flash tone-${sim.lastFlash.tone}`}>
              <b>{sim.lastFlash.title}</b>
              <span>{sim.lastFlash.body}</span>
            </div>
          )}

          {latestGame ? (
            <div className={`bs-tick-game ${latestGame.won ? 'w' : 'l'}`}>
              <span className="bs-tg-wk num">{latestGame.label}</span>
              <div className="bs-tg-match">
                <span className="bs-sb-team">
                  {sim.team?.logo && <img src={sim.team.logo} alt="" width={28} height={28} />}
                  <b>{sim.team?.abbr}</b>
                  <em className="num">{latestGame.usScore}</em>
                </span>
                <span className="bs-sb-vs">–</span>
                <span className="bs-sb-team">
                  <em className="num">{latestGame.oppScore}</em>
                  <b>{latestGame.opponent.abbr}</b>
                  {latestGame.opponent.logo && <img src={latestGame.opponent.logo} alt="" width={28} height={28} />}
                </span>
                <span className={`sim-po-pill ${latestGame.won ? 'w' : 'l'}`}>
                  {latestGame.won ? 'WIN' : 'LOSS'}{latestGame.ot ? ' OT' : ''}
                </span>
              </div>
              <div className="bs-tg-line num">{sim.playerName}: <b>{latestGame.playerLine}</b></div>
            </div>
          ) : (
            <div className="bs-tick-game">
              <div className="bs-tg-line">Kickoff! Taking the field for Week 1…</div>
            </div>
          )}
        </div>
      )}

      {/* 4. LIVE TIMED QUARTER-BY-QUARTER PLAYOFF BROADCAST SCOREBOARD */}
      {sim.phase === 'playoff_live' && po && poLive && (
        <>
          <div className={`card bs-po-board ${po.stage === 'SB' ? 'sb-stage' : ''} ${po.finished ? (po.won ? 'final-w' : 'final-l') : ''}`}>
            <div className="bs-po-top">
              <span className="bs-po-stage-pill">{po.stageTitle}</span>
              <div className="bs-po-top-right">
                <span className={`bs-po-clock num ${po.finished ? 'fin' : po.awaitingCall ? 'crunch' : 'live'}`}>
                  {!po.finished && !po.awaitingCall && <i />}
                  {poClockLabel}
                </span>
                {isPlayoffTicking && (
                  <button
                    type="button"
                    className="prof-outline-btn bs-po-skip"
                    onClick={() => setSim((cur) => skipCurrentPlayoffGame(cur))}
                  >
                    Skip ››
                  </button>
                )}
              </div>
            </div>

            {/* Dual-Team Broadcast Scoreboard + Live Quarter-by-Quarter Linescore */}
            <div className="bs-po-arena">
              <div className="bs-po-side left">
                {sim.team?.logo && <img src={sim.team.logo} alt={sim.team.abbr} width={54} height={54} />}
                <div>
                  <small>#{sim.seed ?? 4} SEED</small>
                  <b>{sim.team?.name}</b>
                </div>
                <span className="bs-po-big num">{poUsLive}</span>
              </div>

              <div className="bs-linescore">
                <table>
                  <thead>
                    <tr>
                      <th>TEAM</th>
                      <th>Q1</th>
                      <th>Q2</th>
                      <th>Q3</th>
                      <th>Q4</th>
                      {po.ot && <th>OT</th>}
                      <th>T</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="us-row">
                      <td><b>{sim.team?.abbr}</b></td>
                      {[0, 1, 2, 3].map((q) => (
                        <td
                          key={q}
                          className={`num ${!po.finished && po.beatIdx > 0 && poLive.currentQuarter === q + 1 ? 'pop' : ''}`}
                        >
                          {poLive.usQ[q] != null ? poLive.usQ[q] : '–'}
                        </td>
                      ))}
                      {po.ot && (
                        <td className={`num ${!po.finished && poLive.currentQuarter === 5 ? 'pop' : ''}`}>
                          {poLive.usQ[4] != null ? poLive.usQ[4] : '–'}
                        </td>
                      )}
                      <td className="num tot"><b>{poUsLive}</b></td>
                    </tr>
                    <tr>
                      <td><b>{po.opponent.abbr}</b></td>
                      {[0, 1, 2, 3].map((q) => (
                        <td
                          key={q}
                          className={`num ${!po.finished && po.beatIdx > 0 && poLive.currentQuarter === q + 1 ? 'pop' : ''}`}
                        >
                          {poLive.oppQ[q] != null ? poLive.oppQ[q] : '–'}
                        </td>
                      ))}
                      {po.ot && (
                        <td className={`num ${!po.finished && poLive.currentQuarter === 5 ? 'pop' : ''}`}>
                          {poLive.oppQ[4] != null ? poLive.oppQ[4] : '–'}
                        </td>
                      )}
                      <td className="num tot"><b>{poOppLive}</b></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bs-po-side right">
                <span className="bs-po-big num">{poOppLive}</span>
                <div>
                  <small>OPPONENT</small>
                  <b>{po.opponent.name}</b>
                </div>
                {po.opponent.logo && <img src={po.opponent.logo} alt={po.opponent.abbr} width={54} height={54} />}
              </div>
            </div>

            {/* Live Timestamped Drive Feed (Newest on Top) */}
            {poFeedNewest.length > 0 && (
              <div className="bs-po-feed">
                {poFeedNewest.map((b, idx) => (
                  <div key={`${b.quarter}-${b.clock}-${idx}`} className={`bs-po-feed-row ${idx === 0 ? 'latest' : ''}`}>
                    {b.note}
                  </div>
                ))}
              </div>
            )}

            {/* Paused in Q1, Q2, Q3, or Q4: Interactive Playoff Play Call right inside the scoreboard! */}
            {po.awaitingCall && (
              <div className="bs-q4-box">
                <div className="bs-q4-head">
                  <span className="games-eyebrow">{po.awaitingCall.eyebrow} · SCORE {poUsLive}–{poOppLive}</span>
                  <h4>{po.awaitingCall.title}</h4>
                </div>
                <div className="bs-choices">
                  {po.awaitingCall.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className="bs-choice"
                      onClick={() => setSim((cur) => applyPlayoffQ4Choice(cur, ch.id))}
                    >
                      <span className="bs-ch-tag">{ch.tag}</span>
                      <b>{ch.label}</b>
                      <p>{ch.detail}</p>
                      <span className={`bs-ch-badge ${ch.badgeTone ? `tone-${ch.badgeTone}` : ''}`}>{ch.badge}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Game Final Banner + Explicit Next Round Button (Never Walks Past!) */}
            {po.finished && (
              <div className={`bs-po-final-bar ${po.won ? 'w' : 'l'}`}>
                <div className="bs-po-fin-txt">
                  <b>
                    {po.won
                      ? (po.stage === 'SB'
                        ? (isCfb ? `🏆 NATIONAL CHAMPIONS! (${poUsLive}–${poOppLive})` : `🏆 SUPER BOWL CHAMPIONS! (${poUsLive}–${poOppLive})`)
                        : `VICTORY! ${sim.team?.abbr} wins ${poUsLive}–${poOppLive}`)
                      : `ELIMINATED · ${po.opponent.abbr} wins ${poOppLive}–${poUsLive}`}
                  </b>
                  <span className="num">{sim.playerName}: {po.playerLine}</span>
                </div>
                <button
                  type="button"
                  className="signin-btn"
                  onClick={() => setSim((cur) => advancePlayoffRound(cur))}
                >
                  {nextRoundLabel}
                </button>
              </div>
            )}
          </div>

          {renderPlayoffBracket()}
        </>
      )}

      {/* 5. Final Season Results — Holographic Canton Collector's Slab + Historic Elevation Ladder */}
      {done && finalEval && (() => {
        const slabGrade =
          finalEval.ranking.score >= 92 ? 'GEM MT'
            : finalEval.ranking.score >= 85 ? 'MINT'
              : finalEval.ranking.score >= 76 ? 'NM-MT'
                : 'CERT'
        const slabTier =
          sim.wonSuperBowl || finalEval.ranking.allTimeRank <= 5
            ? 'gold'
            : finalEval.ranking.nflSeasonRank <= 3
              ? 'em'
              : 'chrome'
        const ringCirc = 2 * Math.PI * 44
        const ringOffset = ringCirc * (1 - Math.min(100, Math.max(8, finalEval.ranking.score)) / 100)
        const bestScore = Math.max(...sim.scores)
        const worstScore = Math.min(...sim.scores)
        const bestIdx = sim.scores.indexOf(bestScore)
        const worstIdx = sim.scores.indexOf(worstScore)
        const inspectedIdx = activeTraitIdx ?? bestIdx
        const inspectedTrait = sim.traits[inspectedIdx]
        const inspectedScore = sim.scores[inspectedIdx] ?? 85
        const inspectedSrc = sim.sourcePlayers[inspectedIdx] ?? (isCfb ? 'CFB Star' : 'NFL Star')
        const awardIcon = (cat: string, lbl: string) => {
          if (lbl.includes('Super Bowl') || lbl.includes('Champion') || lbl.includes('CFP Finalist')) return '🏆'
          if (lbl.includes('MVP') || lbl.includes('Heisman')) return '🥇'
          if (lbl.includes('Player of the Year') || lbl.includes('Award')) return '🎖️'
          if (lbl.includes('All-Pro') || lbl.includes('All-American') || lbl.includes('All-Conf')) return '🛡️'
          if (lbl.includes('Triple Crown') || lbl.includes('Leader') || lbl.includes('Title')) return '👑'
          if (cat === 'milestone') return '💎'
          return '⭐'
        }

        return (
          <>
            {sim.madePlayoffs && renderPlayoffBracket()}

            <div className="bs-finale-grid">
              {/* LEFT: Holographic Graded Canton Collector's Slab */}
              <div
                className={`bs-slab tier-${slabTier}`}
                style={{ '--slab-team': teamAccent } as React.CSSProperties}
              >
                <div className="bs-slab-foil" aria-hidden="true" />
                {sim.team?.logo && (
                  <img src={sim.team.logo} alt="" className="bs-slab-wm" aria-hidden="true" />
                )}

                {/* PSA-Style Graded Top Header Label */}
                <div className="bs-slab-header">
                  <div className="bs-slab-cert">
                    <span className="bs-slab-serial">
                      {isCfb ? 'COLLEGE HALL ARCHIVES · EDITION 1/1' : 'CANTON ARCHIVES · EDITION 1/1'}
                      {isNewBest && <em> ★ NEW PB</em>}
                    </span>
                    <h3>{sim.playerName}</h3>
                    <small>
                      {sim.team?.name ?? (isCfb ? 'CFB' : 'NFL')} ({sim.regWins}–{sim.regLosses}) · {finalEval.ranking.tierLabel}
                    </small>
                  </div>

                  <div className="bs-slab-gradebox">
                    <span>{slabGrade}</span>
                    <b className="num">{finalEval.ranking.score}</b>
                    <small className="num">PB {Math.max(stats.buildBestSeason, finalEval.ranking.score)}</small>
                  </div>
                </div>

                {/* Centerpiece: Laurel NFL Rank · Circular Score Gauge · All-Time Crest */}
                <div className="bs-slab-center">
                  <div className="bs-crest-wing">
                    <svg className="bs-laurel-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true">
                      <path d="M22 68 C10 54, 10 30, 26 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="4 6" />
                      <path d="M66 68 C78 54, 78 30, 62 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="4 6" />
                      <circle cx="44" cy="44" r="28" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.2" />
                    </svg>
                    <div className="bs-wing-val">
                      <b className="num">#{finalEval.ranking.nflSeasonRank}</b>
                      <small>{isCfb ? 'CFB' : 'NFL'} {posMeta.id} YR</small>
                    </div>
                  </div>

                  <div className="bs-gauge-wrap">
                    <svg className="bs-gauge-svg" viewBox="0 0 112 112" aria-label={`Season score ${finalEval.ranking.score} out of 100`}>
                      <circle cx="56" cy="56" r="44" className="bs-g-track" />
                      <circle
                        cx="56"
                        cy="56"
                        r="44"
                        className="bs-g-fill"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="bs-gauge-inner">
                      {sim.team?.logo ? (
                        <img src={sim.team.logo} alt={sim.team.abbr} width={34} height={34} />
                      ) : (
                        <b>{posMeta.id}</b>
                      )}
                      <small className="num">{sim.ovr.toFixed(1)} OVR</small>
                    </div>
                  </div>

                  <div className="bs-crest-wing hist">
                    <svg className="bs-laurel-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true">
                      <polygon points="44,8 74,22 70,58 44,78 18,58 14,22" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.8" fill="currentColor" fillOpacity=".06" />
                    </svg>
                    <div className="bs-wing-val">
                      <b className="num">#{finalEval.ranking.allTimeRank}</b>
                      <small>ALL-TIME {posMeta.id}</small>
                    </div>
                  </div>
                </div>

                {/* Illuminated Glass Trophy Case */}
                <div className="bs-trophy-case">
                  <div className="bs-tc-head">
                    <span>TROPHY CASE &amp; HONORS</span>
                    <small>{finalEval.awards.length} earned</small>
                  </div>
                  {finalEval.awards.length > 0 ? (
                    <div className="bs-trophy-shelf">
                      {finalEval.awards.map((a) => (
                        <div key={a.label} className={`bs-plaque tier-${a.tier}`}>
                          <span className="bs-plaque-ico" aria-hidden="true">{awardIcon(a.category, a.label)}</span>
                          <b>{a.label.replace(/^🏆\s*/, '')}</b>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <small className="bs-no-awards">No league hardware this season — build higher peaks or win crunch-time moments!</small>
                  )}
                </div>

                {/* Interactive 8-Trait DNA Equalizer Spectrum */}
                <div className="bs-dna-box">
                  <div className="bs-dna-top">
                    <span>8-TRAIT BUILD DNA SPECTRUM</span>
                    <div className="bs-dna-legend">
                      <em className="w">⚡ {finalEval.biggestStrength.short} {finalEval.biggestStrength.score}</em>
                      <em className="l">▼ {finalEval.weakestLink.short} {finalEval.weakestLink.score}</em>
                    </div>
                  </div>

                  <div className="bs-dna-bars" role="list" aria-label="Attribute ratings spectrum">
                    {sim.traits.map((tr, i) => {
                      const val = sim.scores[i] ?? 80
                      const hPct = Math.max(20, Math.min(100, Math.round(((val - 60) / 40) * 100)))
                      const isWeapon = i === bestIdx
                      const isWeak = i === worstIdx && !isWeapon
                      const isPicked = i === inspectedIdx
                      return (
                        <button
                          key={tr.key}
                          type="button"
                          className={`bs-dna-col ${isWeapon ? 'weapon' : isWeak ? 'weak' : ''} ${isPicked ? 'on' : ''}`}
                          onMouseEnter={() => setActiveTraitIdx(i)}
                          onFocus={() => setActiveTraitIdx(i)}
                          onClick={() => setActiveTraitIdx(i)}
                          title={`${tr.label} (${val}) · From ${sim.sourcePlayers[i] ?? (isCfb ? 'CFB Star' : 'NFL Star')}`}
                        >
                          <span className="bs-dna-num num">{val}</span>
                          <div className="bs-dna-track">
                            <span className="bs-dna-fill" style={{ height: `${hPct}%` }} />
                          </div>
                          <span className="bs-dna-lbl">{tr.short}</span>
                        </button>
                      )
                    })}
                  </div>

                  {inspectedTrait && (
                    <div className="bs-dna-caption">
                      <span className={`bs-dna-role ${inspectedIdx === bestIdx ? 'w' : inspectedIdx === worstIdx ? 'l' : ''}`}>
                        {inspectedIdx === bestIdx ? '⚡ BIGGEST WEAPON' : inspectedIdx === worstIdx ? '▼ WEAKEST LINK' : 'BUILD TRAIT'}
                      </span>
                      <b>{inspectedTrait.label} ({inspectedScore})</b>
                      <small>Stolen from {inspectedSrc}</small>
                    </div>
                  )}
                </div>

                {/* Slab Action Footer */}
                <div className="bs-finale-btns">
                  <button type="button" className="signin-btn" onClick={handleDownloadSlab}>
                    ↓ Save Collector Card
                  </button>
                  <button type="button" className="prof-outline-btn" onClick={handleShare}>
                    {copied ? '✓ Copied!' : 'Copy recap'}
                  </button>
                  <button type="button" className="prof-outline-btn" onClick={handleReplay}>
                    Replay season
                  </button>
                </div>
              </div>

              {/* RIGHT: Historic Elevation Ladder */}
              <div className="card bs-best-card">
                <div className="sim-sec-head">
                  <h3 className="sim-h">Greatest {posMeta.title} Seasons Ever</h3>
                  <small className="sim-po-summary">
                    {finalEval.ranking.allTimeRank === 1
                      ? '👑 #1 Greatest Season Ever!'
                      : `Ranked #${finalEval.ranking.allTimeRank} All-Time`}
                  </small>
                </div>

                {/* Who You Dethroned / Chasing Next */}
                {(finalEval.ranking.passed || finalEval.ranking.above) && (
                  <div className="bs-delta-strip">
                    {finalEval.ranking.passed && (
                      <div className="bs-delta-chip up">
                        <span>▲ DETHRONED</span>
                        <b>{finalEval.ranking.passed.name}</b>
                        <small>{finalEval.ranking.passed.yearTeam} · {finalEval.ranking.passed.score}</small>
                      </div>
                    )}
                    {finalEval.ranking.above && (
                      <div className="bs-delta-chip chase">
                        <span>🎯 {Math.max(1, finalEval.ranking.above.score - finalEval.ranking.score)} PTS TO PASS</span>
                        <b>{finalEval.ranking.above.name}</b>
                        <small>{finalEval.ranking.above.yearTeam} · {finalEval.ranking.above.score}</small>
                      </div>
                    )}
                  </div>
                )}

                <div className="bs-best-list">
                  {visibleLadder.map((row) => {
                    const barW = Math.max(18, Math.min(100, Math.round(((row.score - 65) / 35) * 100)))
                    return (
                      <div key={`${row.name}-${row.yearTeam}`} className={`bs-best-row ${row.isUser ? 'me' : ''}`}>
                        <span className="bs-br-bg" style={{ width: `${barW}%` }} aria-hidden="true" />
                        <span className={`bs-br-rank num ${row.rank <= 3 ? 'top3' : ''}`}>#{row.rank}</span>
                        <div className="bs-br-info">
                          <b>
                            {row.name}
                            {row.isUser && <span className="bs-you">YOU</span>}
                          </b>
                          <small>{row.yearTeam} · {row.statLine}</small>
                        </div>
                        <span className="bs-br-score num">{row.score}</span>
                      </div>
                    )
                  })}

                  {!finalEval.ranking.inAllTimeTop && (
                    <>
                      <div className="bs-best-gap">•••</div>
                      <div className="bs-best-row me">
                        <span
                          className="bs-br-bg"
                          style={{ width: `${Math.max(18, Math.min(100, Math.round(((finalEval.ranking.score - 65) / 35) * 100)))}%` }}
                          aria-hidden="true"
                        />
                        <span className="bs-br-rank num">#{finalEval.ranking.allTimeRank}</span>
                        <div className="bs-br-info">
                          <b>
                            {sim.playerName}
                            <span className="bs-you">YOU</span>
                          </b>
                          <small>
                            THIS YR · {sim.team?.abbr ?? (isCfb ? 'CFB' : 'NFL')} · #{finalEval.ranking.nflSeasonRank} {isCfb ? 'CFB' : 'NFL'} {posMeta.id} ({sim.regWins}–{sim.regLosses})
                          </small>
                        </div>
                        <span className="bs-br-score num">{finalEval.ranking.score}</span>
                      </div>
                    </>
                  )}
                </div>

                {finalEval.ranking.ladder.length > 5 && (
                  <button
                    type="button"
                    className="linklike bs-expand-btn"
                    onClick={() => setShowAllBest((v) => !v)}
                  >
                    {showAllBest ? 'Show fewer ▴' : `View full All-Time Top ${finalEval.ranking.ladder.length} ▾`}
                  </button>
                )}
              </div>
            </div>

            <div className="card bs-log-card">
              <button
                type="button"
                className="bs-log-toggle"
                onClick={() => setShowLog((v) => !v)}
                aria-expanded={showLog}
              >
                <span>17-Week Regular Season Game Log ({sim.regWins}–{sim.regLosses})</span>
                <small>{showLog ? 'Hide ▴' : 'Show games ▾'}</small>
              </button>

              {showLog && (
                <div className="sim-week-grid bs-week-grid">
                  {regGames.map((g) => (
                    <div key={g.week} className={`sim-game-row ${g.won ? 'w' : 'l'}`}>
                      <span className="sim-wk num">{g.label}</span>
                      {g.opponent.logo && <img src={g.opponent.logo} alt={g.opponent.abbr} width={22} height={22} />}
                      <div className="sim-g-info">
                        <b>vs {g.opponent.abbr}</b>
                        <small>{g.playerLine}</small>
                      </div>
                      <span className={`sim-g-score num ${g.won ? 'pk-w' : 'pk-l'}`}>
                        {g.won ? 'W' : 'L'} {g.usScore}–{g.oppScore}{g.ot ? ' OT' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )
      })()}
    </div>
  )
}
