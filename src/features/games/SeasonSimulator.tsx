import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import type { Team } from '../../api'
import type { TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import Avatar from '../game/Avatar'
import { copyShareText, todayKey, useGamesStats, type SavedChampDraft, type SlotRole } from './gameData'
import { ovrToGrade, type GradeInfo } from './historicPlayers'

export interface SimStarter {
  slotId: string
  role: SlotRole
  group: 'offense' | 'defense'
  name: string
  jersey: string
  headshot?: string
  team: Team
  gradeInfo: GradeInfo
  isHistoric: boolean
}

interface SimGameResult {
  index: number
  label: string // "WK 1" .. "WK 17", "WC", "DIV", "CONF", "SB"
  stage: 'reg' | 'playoff'
  opp: Team
  oppOvr: number
  usScore: number
  oppScore: number
  won: boolean
  ot: boolean
  mvp: SimStarter
  mvpLine: string
}

interface SeasonOutcome {
  games: SimGameResult[]
  regWins: number
  regLosses: number
  playoffWins: number
  playoffResult: string
  wonSuperBowl: boolean
  undefeated: boolean
  pf: number
  pa: number
  seasonMvp: SimStarter | null
  seasonMvpCount: number
  gotBye: boolean
  offOvr: number
  defOvr: number
  totalOvr: number
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Converts a real NFL team's live win% into an opponent OVR rating (73..93). */
function teamInfoOvr(info: TeamInfo): number {
  const gp = info.row.wins + info.row.losses + info.row.ties
  const pct = gp > 0 ? (info.row.wins + info.row.ties * 0.5) / gp : 0.5
  return Math.round(73 + pct * 20)
}

/** Realistic NFL scoring generator (multiples of 3 & 7 + occasional 2pt/FG mix). */
function realisticNflScore(expected: number): number {
  const raw = Math.max(3, Math.round(expected + (Math.random() - 0.5) * 18))
  // Snap away from impossible NFL scores like 1, 2, 4, 5
  if (raw <= 4) return 3
  if (raw === 5) return 6
  return raw
}

function makeMvpLine(p: SimStarter, usScore: number, oppScore: number): string {
  const elite = p.gradeInfo.ovr >= 92 ? 1.2 : p.gradeInfo.ovr >= 85 ? 1.05 : 0.9
  switch (p.role) {
    case 'QB': {
      const yds = Math.round((215 + Math.random() * 145) * elite)
      const tds = Math.max(1, Math.min(5, Math.round(usScore / 9)))
      return `${yds} PASS YDS, ${tds} TD`
    }
    case 'RB': {
      const yds = Math.round((82 + Math.random() * 78) * elite)
      const tds = Math.max(1, Math.min(3, Math.round(usScore / 14)))
      return `${yds} RUSH YDS, ${tds} TD`
    }
    case 'WR':
    case 'TE': {
      const rec = Math.round((5 + Math.random() * 5) * elite)
      const yds = Math.round((74 + Math.random() * 88) * elite)
      const tds = Math.random() < 0.72 ? (Math.random() < 0.35 ? 2 : 1) : 0
      return `${rec} REC, ${yds} YDS${tds > 0 ? `, ${tds} TD` : ''}`
    }
    case 'DL': {
      const sacks = (1 + Math.floor(Math.random() * 3) * 0.5).toFixed(1).replace(/\.0$/, '')
      const tkl = 4 + Math.floor(Math.random() * 5)
      return `${sacks} SACK${sacks === '1' ? '' : 'S'}, ${tkl} TKL`
    }
    case 'LB': {
      const tkl = Math.round((8 + Math.random() * 6) * elite)
      const extra = oppScore <= 17 ? ', 1 INT' : ', 1 SACK'
      return `${tkl} TKL${extra}`
    }
    case 'CB':
    case 'S': {
      const ints = Math.random() < 0.7 ? 1 : 2
      const pd = ints + 1 + Math.floor(Math.random() * 3)
      return `${ints} INT, ${pd} PD`
    }
  }
}

function pickWeightedMvp(starters: SimStarter[], won: boolean): SimStarter {
  const weights = starters.map((s) => {
    const base = Math.max(1, s.gradeInfo.ovr - 65)
    const qbBoost = s.role === 'QB' ? 1.7 : s.group === 'offense' ? 1.25 : 1.0
    return base * qbBoost * (won ? 1.1 : 1)
  })
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < starters.length; i++) {
    r -= weights[i]
    if (r <= 0) return starters[i]
  }
  return starters[0]
}

function simulateSingleGame(
  index: number,
  label: string,
  stage: 'reg' | 'playoff',
  opp: Team,
  oppOvr: number,
  starters: SimStarter[],
  offOvr: number,
  defOvr: number,
): SimGameResult {
  const totalOvr = offOvr * 0.54 + defOvr * 0.46
  // Higher squad OVR dominates; even a 95 OVR superteam faces real tension in playoffs
  const edge = totalOvr - oppOvr
  const spreadFactor = stage === 'playoff' ? 0.62 : 0.72
  const expectedUs = 22.5 + (offOvr - 82) * 0.75 + (edge > 0 ? edge * 0.2 : 0)
  const expectedOpp = 21.5 + (oppOvr - 82) * 0.72 - (defOvr - 82) * 0.52

  let usScore = realisticNflScore(expectedUs)
  let oppScore = realisticNflScore(expectedOpp)

  // Blend win probability smoothly with team rating advantage
  const winProb = 1 / (1 + Math.exp(-(edge * spreadFactor) / 5.2))
  const shouldWin = Math.random() < winProb

  let ot = false
  if (usScore === oppScore) {
    ot = true
    if (shouldWin) usScore += Math.random() < 0.55 ? 3 : 6
    else oppScore += Math.random() < 0.55 ? 3 : 6
  } else if (shouldWin && usScore < oppScore) {
    // Flip a close game if rating advantage rolled a win
    const gap = Math.max(3, Math.min(14, Math.abs(usScore - oppScore)))
    usScore = oppScore + (gap === 4 || gap === 5 ? 3 : gap)
  } else if (!shouldWin && usScore > oppScore) {
    const gap = Math.max(3, Math.min(14, Math.abs(usScore - oppScore)))
    oppScore = usScore + (gap === 4 || gap === 5 ? 3 : gap)
  }

  const won = usScore > oppScore
  const mvp = pickWeightedMvp(starters, won)

  return {
    index,
    label,
    stage,
    opp,
    oppOvr,
    usScore,
    oppScore,
    won,
    ot,
    mvp,
    mvpLine: makeMvpLine(mvp, usScore, oppScore),
  }
}

function simulateFullSeason(starters: SimStarter[], teamInfos: TeamInfo[], isCfb: boolean): SeasonOutcome {
  const off = starters.filter((s) => s.group === 'offense')
  const def = starters.filter((s) => s.group === 'defense')
  // QB counts slightly extra on offense
  const offWeighted = off.reduce((s, p) => s + p.gradeInfo.ovr * (p.role === 'QB' ? 1.5 : 1), 0)
  const offDiv = off.reduce((s, p) => s + (p.role === 'QB' ? 1.5 : 1), 0) || 1
  const offOvr = offWeighted / offDiv
  const defOvr = def.reduce((s, p) => s + p.gradeInfo.ovr, 0) / (def.length || 1)
  const totalOvr = offOvr * 0.54 + defOvr * 0.46

  const regLen = isCfb ? 12 : 17
  const playoffCutoff = isCfb ? 8 : 9
  const byeCutoff = isCfb ? 11 : 14

  // Build regular-season schedule from real teams
  const schedule = shuffle(teamInfos).slice(0, regLen)
  const games: SimGameResult[] = []
  let regWins = 0
  let regLosses = 0

  schedule.forEach((info, i) => {
    const g = simulateSingleGame(i, `WK ${i + 1}`, 'reg', info.team, teamInfoOvr(info), starters, offOvr, defOvr)
    games.push(g)
    if (g.won) regWins++
    else regLosses++
  })

  // Playoffs: NFL (9+ wins, 14+ bye) vs CFB 12-Team CFP (8+ wins, 11+ top-4 bye)
  const contenders = [...teamInfos]
    .sort((a, b) => teamInfoOvr(b) - teamInfoOvr(a))
    .slice(0, 10)
  const playoffOpps = shuffle(contenders)

  let playoffWins = 0
  let wonSuperBowl = false
  let playoffResult = isCfb ? 'Missed CFP Playoffs' : 'Missed Playoffs'

  if (regWins >= playoffCutoff) {
    const rounds: { label: string; oppBoost: number; lossText: string }[] = isCfb
      ? regWins >= byeCutoff
        ? [
            { label: 'DIV', oppBoost: 1, lossText: 'Lost in CFP Quarterfinal' },
            { label: 'CONF', oppBoost: 2, lossText: 'Lost in CFP Semifinal' },
            { label: 'SB', oppBoost: 3, lossText: 'Lost in National Championship' },
          ]
        : [
            { label: 'WC', oppBoost: 0, lossText: 'Lost in CFP First Round' },
            { label: 'DIV', oppBoost: 1, lossText: 'Lost in CFP Quarterfinal' },
            { label: 'CONF', oppBoost: 2, lossText: 'Lost in CFP Semifinal' },
            { label: 'SB', oppBoost: 3, lossText: 'Lost in National Championship' },
          ]
      : regWins >= byeCutoff
        ? [
            { label: 'DIV', oppBoost: 1, lossText: 'Lost in Divisional Round' },
            { label: 'CONF', oppBoost: 2, lossText: 'Lost in Conference Championship' },
            { label: 'SB', oppBoost: 3, lossText: 'Lost in the Super Bowl' },
          ]
        : [
            { label: 'WC', oppBoost: 0, lossText: 'Lost in Wild Card Round' },
            { label: 'DIV', oppBoost: 1, lossText: 'Lost in Divisional Round' },
            { label: 'CONF', oppBoost: 2, lossText: 'Lost in Conference Championship' },
            { label: 'SB', oppBoost: 3, lossText: 'Lost in the Super Bowl' },
          ]

    let alive = true
    rounds.forEach((rd, idx) => {
      if (!alive) return
      const oppInfo = playoffOpps[idx % playoffOpps.length]
      const oppOvr = Math.min(95, Math.max(84, teamInfoOvr(oppInfo) + rd.oppBoost))
      const g = simulateSingleGame(
        games.length,
        rd.label,
        'playoff',
        oppInfo.team,
        oppOvr,
        starters,
        offOvr,
        defOvr,
      )
      games.push(g)
      if (g.won) {
        playoffWins++
        if (rd.label === 'SB') {
          wonSuperBowl = true
          playoffResult = isCfb
            ? regLosses === 0
              ? `${regWins + playoffWins}-0 UNDEFEATED NATIONAL CHAMPS`
              : 'National Champions'
            : regLosses === 0
              ? '20-0 UNDEFEATED SUPER BOWL CHAMPS'
              : 'Super Bowl Champions'
        }
      } else {
        alive = false
        playoffResult = rd.lossText
      }
    })
  }

  // Tally Season MVP across simulated games
  const mvpCounts = new Map<string, { starter: SimStarter; count: number }>()
  let pf = 0
  let pa = 0
  for (const g of games) {
    pf += g.usScore
    pa += g.oppScore
    const prev = mvpCounts.get(g.mvp.slotId)
    mvpCounts.set(g.mvp.slotId, { starter: g.mvp, count: (prev?.count ?? 0) + 1 })
  }
  const topMvp = [...mvpCounts.values()].sort((a, b) => b.count - a.count)[0]
  const seasonMvp = topMvp?.starter ?? null
  const seasonMvpCount = topMvp?.count ?? 0

  return {
    games,
    regWins,
    regLosses,
    playoffWins,
    playoffResult,
    wonSuperBowl,
    undefeated: regLosses === 0 && wonSuperBowl,
    pf,
    pa,
    seasonMvp,
    seasonMvpCount,
    gotBye: regWins >= byeCutoff,
    offOvr,
    defOvr,
    totalOvr,
  }
}

export default function SeasonSimulator({
  starters,
  teamInfos,
  onBackToField,
  onNewDraft,
}: {
  starters: SimStarter[]
  teamInfos: TeamInfo[]
  onBackToField: () => void
  onNewDraft: () => void
}) {
  const navigate = useNavigate()
  const { isCfb } = useLeague()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()
  const [outcome] = useState<SeasonOutcome>(() => simulateFullSeason(starters, teamInfos, isCfb))
  const regTotalGames = isCfb ? 12 : 17
  const playoffCutoff = isCfb ? 8 : 9
  const [revealed, setRevealed] = useState(0)
  const [running, setRunning] = useState(true)
  const [copied, setCopied] = useState(false)
  const [champDismissed, setChampDismissed] = useState(false)
  const [savedDraft, setSavedDraft] = useState(false)
  const [pickingOther, setPickingOther] = useState(false)

  const totalGames = outcome.games.length
  const done = revealed >= totalGames
  const showChampPopup = done && outcome.wonSuperBowl && !champDismissed

  // Step through each week live so the undefeated chase feels electric
  useEffect(() => {
    if (!running || done) return
    const nextIsPlayoff = outcome.games[revealed]?.stage === 'playoff'
    const delay = nextIsPlayoff ? 520 : 210
    const id = window.setTimeout(() => {
      setRevealed((r) => r + 1)
    }, delay)
    return () => window.clearTimeout(id)
  }, [running, done, revealed, outcome.games])

  // Record best win total & Super Bowl rings once season finishes
  useEffect(() => {
    if (!done) return
    const totalWins = outcome.regWins + outcome.playoffWins
    const patch: Partial<typeof stats> = {}
    if (totalWins > stats.elevenBestWins) patch.elevenBestWins = totalWins
    if (outcome.wonSuperBowl) {
      patch.elevenRings = stats.elevenRings + 1
      unlockAchievement(user?.uid, 'eleven_ring')
      if (outcome.regLosses === 0) {
        unlockAchievement(user?.uid, 'eleven_undefeated')
      }
    }
    if (Object.keys(patch).length > 0) updateStats(patch)
    // Only run once when a specific outcome completes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, outcome])

  const shownGames = useMemo(() => outcome.games.slice(0, revealed), [outcome.games, revealed])
  const liveReg = shownGames.filter((g) => g.stage === 'reg')
  const livePlayoff = shownGames.filter((g) => g.stage === 'playoff')
  const curW = shownGames.filter((g) => g.won).length
  const curL = shownGames.filter((g) => !g.won).length
  const regW = liveReg.filter((g) => g.won).length
  const regL = liveReg.filter((g) => !g.won).length
  const stillUndefeated = curL === 0 && shownGames.length > 0

  const handleShare = async () => {
    const grade = ovrToGrade(outcome.totalOvr)
    const regStr = `${outcome.regWins}-${outcome.regLosses}`
    const totalW = outcome.regWins + outcome.playoffWins
    const totalL = outcome.regLosses + (outcome.wonSuperBowl ? 0 : outcome.games.filter((g) => g.stage === 'playoff' && !g.won).length)
    const mvpStr = outcome.seasonMvp ? `MVP: ${outcome.seasonMvp.name} (${outcome.seasonMvp.role})` : ''
    const text = [
      `${isCfb ? 'CFB' : 'NFL'} 11 Season Sim · Squad Grade ${grade.grade} (${outcome.totalOvr.toFixed(1)} OVR)`,
      `Regular Season: ${regStr} · Overall: ${totalW}-${totalL}`,
      `Result: ${outcome.wonSuperBowl ? '🏆 ' : ''}${outcome.playoffResult}`,
      mvpStr,
    ].filter(Boolean).join('\n')
    const ok = await copyShareText(text)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleSaveDraft = () => {
    if (savedDraft) return
    const grade = ovrToGrade(outcome.totalOvr)
    const totalW = outcome.regWins + outcome.playoffWins
    const totalL = outcome.regLosses
    const entry: SavedChampDraft = {
      id: `champ-${Date.now()}`,
      savedAt: todayKey(),
      record: `${totalW}-${totalL}`,
      undefeated: outcome.undefeated,
      grade: grade.grade,
      ovr: Number(outcome.totalOvr.toFixed(1)),
      mvpName: outcome.seasonMvp?.name ?? starters[0]?.name ?? 'Squad',
      players: starters.map((s) => ({
        role: s.role,
        name: s.name,
        teamAbbr: s.team.abbr,
        grade: s.gradeInfo.grade,
        isHistoric: s.isHistoric,
      })),
    }
    updateStats({ savedDrafts: [entry, ...stats.savedDrafts].slice(0, 12) })
    setSavedDraft(true)
    unlockAchievement(user?.uid, 'eleven_saved')
  }

  const offGrade = ovrToGrade(outcome.offOvr)
  const defGrade = ovrToGrade(outcome.defOvr)
  const totGrade = ovrToGrade(outcome.totalOvr)

  const livePf = shownGames.reduce((s, g) => s + g.usScore, 0)
  const livePa = shownGames.reduce((s, g) => s + g.oppScore, 0)
  const liveDiff = livePf - livePa
  const gamesPlayed = shownGames.length || 1
  const ppg = (livePf / gamesPlayed).toFixed(1)
  const papg = (livePa / gamesPlayed).toFixed(1)
  const regPct = liveReg.length > 0 ? (regW / liveReg.length).toFixed(3).replace(/^0/, '') : '.000'
  const playoffByLabel = new Map(livePlayoff.map((g) => [g.label, g]))
  const showPlayoffTrack = livePlayoff.length > 0 || (done && outcome.regWins >= playoffCutoff)
  const eliminated = done && !outcome.wonSuperBowl

  const PLAYOFF_STAGES: { key: 'WC' | 'DIV' | 'CONF' | 'SB'; name: string }[] = isCfb
    ? [
        { key: 'WC', name: 'First Round' },
        { key: 'DIV', name: 'Quarterfinals' },
        { key: 'CONF', name: 'Semifinals' },
        { key: 'SB', name: 'National Title' },
      ]
    : [
        { key: 'WC', name: 'Wild Card' },
        { key: 'DIV', name: 'Divisional' },
        { key: 'CONF', name: 'Conf. Champ' },
        { key: 'SB', name: 'Super Bowl' },
      ]

  return (
    <div className="sim-shell">
      {/* Top Broadcast Season Recap Dashboard */}
      <div
        className={`card sim-hero ${done && outcome.wonSuperBowl ? 'champ' : ''} ${stillUndefeated ? 'unbeaten' : ''} ${eliminated ? 'elim' : ''}`}
      >
        <div className="sim-hero-top">
          <div className="sim-rec-block">
            <span className="wl-eyebrow">
              {done
                ? outcome.undefeated
                  ? isCfb ? 'PERFECT SEASON · UNDEFEATED NATIONAL CHAMPS' : 'PERFECT SEASON · 20-0 IMMORTALITY'
                  : outcome.wonSuperBowl
                    ? isCfb ? 'NATIONAL CHAMPIONS' : 'SUPER BOWL CHAMPIONS'
                    : 'SEASON FINAL'
                : stillUndefeated
                  ? isCfb ? 'UNDEFEATED RUN · CHASING PERFECTION' : 'UNDEFEATED RUN · CHASING 20-0'
                  : isCfb ? 'CFB SEASON SIMULATION' : 'NFL SEASON SIMULATION'}
            </span>
            <div className="sim-rec-line">
              <h2 className="num">{curW}–{curL}</h2>
              {done ? (
                <span className={`sim-outcome-pill ${outcome.wonSuperBowl ? 'champ' : 'out'}`}>
                  {outcome.wonSuperBowl ? '🏆 ' : ''}{outcome.playoffResult}
                </span>
              ) : (
                <span className="sim-outcome-pill live">
                  {livePlayoff.length > 0 ? (isCfb ? 'CFP Live' : 'Playoffs Live') : `Week ${Math.min(regTotalGames, liveReg.length)} of ${regTotalGames}`}
                </span>
              )}
            </div>
          </div>

          <div className="sim-hero-right">
            <div className="sim-ratings">
              <div className="sim-rpill">
                <small>OFF</small>
                <span className={`grade-chip grade-${offGrade.tier}`}>{offGrade.grade}</span>
              </div>
              <div className="sim-rpill">
                <small>DEF</small>
                <span className={`grade-chip grade-${defGrade.tier}`}>{defGrade.grade}</span>
              </div>
              <div className="sim-rpill">
                <small>OVR</small>
                <span className={`grade-chip grade-${totGrade.tier}`}>{totGrade.grade}</span>
              </div>
            </div>

            <div className="sim-controls">
              {!done ? (
                <>
                  <button type="button" className="prof-outline-btn" onClick={() => setRunning((r) => !r)}>
                    {running ? 'Pause' : 'Resume'}
                  </button>
                  <button type="button" className="signin-btn" onClick={() => { setRevealed(totalGames); setRunning(false) }}>
                    Skip to Final →
                  </button>
                </>
              ) : outcome.wonSuperBowl ? (
                <button type="button" className="signin-btn" onClick={() => setChampDismissed(false)}>
                  🏆 Champions Menu
                </button>
              ) : (
                <>
                  <button type="button" className="signin-btn" onClick={onNewDraft}>
                    Draft new 11
                  </button>
                  <button type="button" className="prof-outline-btn" onClick={handleShare}>
                    {copied ? '✓ Copied!' : 'Share season'}
                  </button>
                </>
              )}
              <button type="button" className="prof-outline-btn" onClick={onBackToField}>
                ‹ View lineup
              </button>
            </div>
          </div>
        </div>

        {/* 4-Tile Season KPI Strip */}
        <div className="sim-kpis">
          <div className="sim-kpi">
            <span className="sim-kpi-lbl">Regular Season</span>
            <div className="sim-kpi-val num">
              <b>{regW}–{regL}</b>
              <small>{regPct}</small>
            </div>
            <div className="sim-barcode" aria-label={`${regTotalGames}-week win/loss timeline`}>
              {Array.from({ length: regTotalGames }, (_, i) => {
                const g = liveReg[i]
                return (
                  <span
                    key={i}
                    className={`sim-bar ${g ? (g.won ? 'w' : 'l') : 'tbd'}`}
                    title={g ? `${g.label}: ${g.won ? 'W' : 'L'} ${g.usScore}-${g.oppScore} vs ${g.opp.abbr}` : `WK ${i + 1}`}
                  />
                )
              })}
            </div>
          </div>

          <div className="sim-kpi">
            <span className="sim-kpi-lbl">Scoring Avg</span>
            <div className="sim-kpi-val num">
              <b>{ppg}</b>
              <small>PPG</small>
            </div>
            <span className="sim-kpi-sub num">
              {livePf} PF · {livePa} PA ({papg} allowed)
            </span>
          </div>

          <div className="sim-kpi">
            <span className="sim-kpi-lbl">Point Differential</span>
            <div className={`sim-kpi-val num ${liveDiff > 0 ? 'pk-w' : liveDiff < 0 ? 'pk-l' : ''}`}>
              <b>{liveDiff > 0 ? `+${liveDiff}` : liveDiff}</b>
              <small>{liveDiff >= 0 ? `+${(liveDiff / gamesPlayed).toFixed(1)}` : (liveDiff / gamesPlayed).toFixed(1)}/gm</small>
            </div>
            <span className="sim-kpi-sub">
              {livePlayoff.length > 0
                ? `Playoffs: ${livePlayoff.filter((g) => g.won).length}–${livePlayoff.filter((g) => !g.won).length}`
                : outcome.gotBye && done
                  ? '#1 Seed · First-Round Bye'
                  : stats.elevenRings > 0
                    ? `Career Rings: 🏆 ${stats.elevenRings}`
                    : isCfb ? 'Road to the National Title' : 'Road to the Super Bowl'}
            </span>
          </div>

          <div className="sim-kpi sim-kpi-mvp">
            {done && outcome.seasonMvp ? (
              <>
                <Avatar
                  name={outcome.seasonMvp.name}
                  jersey={outcome.seasonMvp.jersey}
                  headshot={outcome.seasonMvp.headshot}
                  teamColor={readableColor(outcome.seasonMvp.team.color)}
                />
                <div className="sim-mvp-txt">
                  <span className="sim-kpi-lbl gold">TEAM MVP</span>
                  <b>{outcome.seasonMvp.name}</b>
                  <small>
                    {outcome.seasonMvp.role} · {outcome.seasonMvp.team.abbr} · {outcome.seasonMvpCount}× Game MVP
                  </small>
                </div>
              </>
            ) : (
              <>
                <span className="sim-kpi-lbl gold">TEAM MVP</span>
                <div className="sim-kpi-val"><b>TBD</b></div>
                <span className="sim-kpi-sub">Awarded at season end</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 4-Stage NFL Playoff Bracket Journey (always 4 balanced columns, never stretches!) */}
      {showPlayoffTrack && (
        <div className="card sim-section">
          <div className="sim-sec-head">
            <h3 className="sim-h">
              {isCfb ? '12-Team CFP · Road to the National Title' : 'NFL Playoffs · Road to the Super Bowl'}
            </h3>
            <small className="sim-po-summary">
              {outcome.wonSuperBowl && done
                ? isCfb ? '🏆 National Champions' : '🏆 Super Bowl Champions'
                : outcome.gotBye
                  ? isCfb ? 'Top-4 Seed · First-Round Bye' : '#1 Seed · First-Round Bye'
                  : `${livePlayoff.filter((g) => g.won).length}–${livePlayoff.filter((g) => !g.won).length} Postseason`}
            </small>
          </div>
          <div className="sim-po-track">
            {PLAYOFF_STAGES.map((stage, i) => {
              const g = playoffByLabel.get(stage.key)
              const isBye = stage.key === 'WC' && outcome.gotBye
              const isSb = stage.key === 'SB'

              if (isBye) {
                return (
                  <div key={stage.key} className="sim-po-card bye">
                    <div className="sim-po-head">
                      <span className="sim-stage-tag">RD 1 · {stage.name}</span>
                      <span className="sim-po-pill bye">BYE</span>
                    </div>
                    <div className="sim-po-bye-body">
                      <b>{isCfb ? 'Top-4 Seed First-Round Bye' : '#1 Seed First-Round Bye'}</b>
                      <small>Clinched with {outcome.regWins} regular-season wins</small>
                    </div>
                  </div>
                )
              }

              if (g) {
                return (
                  <div key={stage.key} className={`sim-po-card ${g.won ? 'w' : 'l'} ${isSb ? 'sb' : ''}`}>
                    <div className="sim-po-head">
                      <span className="sim-stage-tag">RD {i + 1} · {stage.name}</span>
                      <span className={`sim-po-pill ${g.won ? 'w' : 'l'}`}>
                        {g.won ? (isSb ? '🏆 CHAMPS' : 'ADVANCE') : 'ELIMINATED'}
                      </span>
                    </div>
                    <div className="sim-po-match">
                      <img src={g.opp.logo} alt={g.opp.abbr} width={34} height={34} />
                      <div className="sim-po-opp">
                        <small>vs {g.opp.name}</small>
                        <div className="sim-score num">
                          <span className={g.won ? 'pk-w' : 'pk-l'}>{g.usScore}</span>
                          <span className="sim-sc-sep">–</span>
                          <span>{g.oppScore}</span>
                          {g.ot && <em>OT</em>}
                        </div>
                      </div>
                    </div>
                    <div className="sim-mvp-line">
                      <b>{g.mvp.name}</b> · {g.mvpLine}
                    </div>
                  </div>
                )
              }

              return (
                <div key={stage.key} className={`sim-po-card locked ${isSb ? 'sb' : ''}`}>
                  <div className="sim-po-head">
                    <span className="sim-stage-tag">RD {i + 1} · {stage.name}</span>
                    <span className="sim-po-pill locked">{done ? '—' : 'NEXT'}</span>
                  </div>
                  <div className="sim-po-locked-body">
                    <span className="sim-lock-icon" aria-hidden="true">{isSb ? '🏆' : '›'}</span>
                    <small>{done ? 'Did not reach' : 'Awaiting matchup'}</small>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Regular Season Game Log */}
      <div className="card sim-section">
        <div className="sim-sec-head">
          <h3 className="sim-h">{regTotalGames}-Game Regular Season</h3>
          <small className="num">{regW}–{regL}</small>
        </div>
        <div className="sim-week-grid">
          {liveReg.map((g) => (
            <div key={g.index} className={`sim-game-row ${g.won ? 'w' : 'l'}`}>
              <span className="sim-wk">{g.label}</span>
              <img src={g.opp.logo} alt={g.opp.abbr} width={22} height={22} />
              <div className="sim-g-info">
                <b>vs {g.opp.abbr}</b>
                <small>{g.mvp.name} · {g.mvpLine}</small>
              </div>
              <span className="sim-g-score num">
                {g.usScore}–{g.oppScore}{g.ot ? ' OT' : ''}
              </span>
              <span className={`wl ${g.won ? 'wl-W' : 'wl-L'}`}>{g.won ? 'W' : 'L'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Super Bowl Champions Celebration Popup */}
      {showChampPopup && (
        <div className="palette-backdrop" onMouseDown={() => setChampDismissed(true)}>
          <div
            className="palette champ-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Super Bowl Champions"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="champ-glow" aria-hidden="true" />
            <div className="champ-trophy" aria-hidden="true">
              <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
                <defs>
                  <linearGradient id="lombardi" x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#fff4c2" />
                    <stop offset="0.45" stopColor="#f5c542" />
                    <stop offset="1" stopColor="#b87b12" />
                  </linearGradient>
                </defs>
                <ellipse cx="32" cy="18" rx="14" ry="8.5" transform="rotate(-24 32 18)" fill="url(#lombardi)" stroke="#fff2b8" strokeWidth="1.5" />
                <path d="M27 20L37 15.5" stroke="#5b3b04" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M24 27L32 24L40 27L44 54H20L24 27Z" fill="url(#lombardi)" stroke="#ffe599" strokeWidth="1.3" strokeLinejoin="round" />
                <rect x="16" y="54" width="32" height="5" rx="2.5" fill="#d4961e" />
              </svg>
            </div>

            <span className="champ-eyebrow">
              {outcome.undefeated
                ? isCfb ? 'PERFECT SEASON · UNDEFEATED NATIONAL CHAMPS' : 'PERFECT 20-0 · UNDEFEATED SEASON'
                : isCfb ? 'NATIONAL CHAMPIONS' : 'WORLD CHAMPIONS'}
            </span>
            <h2>
              {outcome.undefeated
                ? 'You Went Undefeated!'
                : isCfb ? 'You Won the National Title!' : 'You Won the Super Bowl!'}
            </h2>
            <p className="champ-sub">
              Your drafted Starting 11 conquered {isCfb ? 'college football' : 'the NFL'} with a{' '}
              <b>{outcome.regWins + outcome.playoffWins}–{outcome.regLosses}</b> championship run
              ({outcome.regWins}–{outcome.regLosses} reg · {outcome.playoffWins}–0 playoffs).
            </p>

            <div className="champ-stats">
              <div>
                <small>Squad Grade</small>
                <span className={`grade-chip grade-${totGrade.tier}`}>
                  {totGrade.grade} <small>{outcome.totalOvr.toFixed(1)}</small>
                </span>
              </div>
              <div>
                <small>Point Diff</small>
                <b className="num pk-w">
                  {outcome.pf - outcome.pa >= 0 ? `+${outcome.pf - outcome.pa}` : outcome.pf - outcome.pa}
                </b>
              </div>
              {outcome.seasonMvp && (
                <div>
                  <small>Team MVP</small>
                  <b>{outcome.seasonMvp.name}</b>
                </div>
              )}
            </div>

            <p className="champ-prompt">What would you like to do next?</p>

            <div className="champ-actions">
              <button type="button" className="signin-btn champ-btn" onClick={onNewDraft}>
                Play again with a new draft
              </button>
              <button
                type="button"
                className={`prof-outline-btn champ-btn ${savedDraft ? 'saved' : ''}`}
                disabled={savedDraft}
                onClick={handleSaveDraft}
              >
                {savedDraft ? '✓ Draft saved to Trophy Case' : 'Save this draft'}
              </button>
              <button
                type="button"
                className="prof-outline-btn champ-btn"
                onClick={() => setPickingOther((v) => !v)}
              >
                {pickingOther ? 'Choose a game below ▾' : 'Play another game'}
              </button>
            </div>

            {pickingOther && (
              <div className="champ-other-games">
                <button type="button" onClick={() => navigate('/games?play=build')}>
                  {isCfb ? 'Build a CFB Star' : 'Build a Player'}
                </button>
                <button type="button" onClick={() => navigate('/games?play=grid')}>
                  {isCfb ? 'CFB Transfer Grid' : 'NFL Grid 3×3'}
                </button>
                <button type="button" onClick={() => navigate('/games?play=guess')}>
                  {isCfb ? 'Guess the CFB Player' : 'Guess the Player'}
                </button>
                <button type="button" onClick={() => navigate('/games?play=higher')}>Higher or Lower</button>
              </div>
            )}

            <button
              type="button"
              className="linklike champ-dismiss"
              onClick={() => setChampDismissed(true)}
            >
              Inspect season box scores
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
