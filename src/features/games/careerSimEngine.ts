import type { LeagueId } from '../../lib/league'
import type { BuildPosition, TraitDef } from './buildPlayerData'
import { CFB_HISTORIC_SEASONS } from './cfbData'

export interface SimTeam {
  id: string
  abbr: string
  name: string
  logo: string
  color: string
}

export interface WeekGame {
  week: number
  label: string
  stage: 'regular' | 'playoff'
  opponent: SimTeam
  usScore: number
  oppScore: number
  won: boolean
  ot: boolean
  playerLine: string
  // Raw numeric game stats accumulated live week by week
  g1: number
  g2: number
  g3: number
  g4: number
  g5: number
}

export interface SeasonStatBox {
  label: string
  value: string
  accent?: boolean
}

export interface SeasonAward {
  label: string
  category: 'champ' | 'honor' | 'milestone'
  tier: 'gold' | 'em' | 'blue' | 'purple'
}

export interface BuildTraitBreakdown {
  label: string
  short: string
  score: number
  sourcePlayer: string
  note: string
}

export interface SeasonScorebug {
  stage: string
  clock: string
  situation: string
  usScore: number
  oppScore: number
  opponent: SimTeam
}

export interface SeasonChoice {
  id: string
  label: string
  tag: string
  detail: string
  badge: string
  badgeTone?: 'pos' | 'neg' | 'neutral'
  teamPreview?: SimTeam
}

export interface SeasonDecision {
  id: 'pick_team' | 'week6_adjust' | 'week12_primetime'
  category: 'team' | 'strategy' | 'clutch'
  eyebrow: string
  title: string
  prompt: string
  scorebug?: SeasonScorebug
  choices: SeasonChoice[]
}

export interface BestSeasonEntry {
  name: string
  yearTeam: string
  statLine: string
  score: number
  isUser?: boolean
}

export interface BestSeasonRanking {
  score: number
  /** Rank among the 32 NFL starters THIS season (#1..#32). */
  nflSeasonRank: number
  /** Exact All-Time Single-Season Rank (#1..#12 if in All-Time Top 12, or estimated #13..#50). */
  allTimeRank: number
  inAllTimeTop: boolean
  tierLabel: string
  ladder: (BestSeasonEntry & { rank: number })[]
  above: BestSeasonEntry | null
  passed: BestSeasonEntry | null
}

export interface PlayoffBeat {
  quarter: number
  clock: string
  usDelta: number
  oppDelta: number
  note: string
}

export interface PlayoffCallPrompt {
  quarter: number
  clock: string
  eyebrow: string
  title: string
  kind: 'early' | 'late'
  choices: SeasonChoice[]
}

export interface ActivePlayoffGame {
  stage: 'WC' | 'DIV' | 'CONF' | 'SB'
  stageTitle: string
  opponent: SimTeam
  beats: PlayoffBeat[]
  beatIdx: number
  quarterBuilt: number
  firstHalfCallQ: 1 | 2
  secondHalfCallQ: 3 | 4
  earlyCallDone: boolean
  lateCallDone: boolean
  scriptBias: number
  awaitingCall: PlayoffCallPrompt | null
  playerLine: string
  finished: boolean
  won: boolean
  ot: boolean
}

export interface SingleSeasonState {
  league: LeagueId
  pos: BuildPosition
  playerName: string
  traits: TraitDef[]
  scores: number[]
  sourcePlayers: string[]
  ovr: number
  team: SimTeam | null
  teamSupport: number
  usageMod: number
  clutchMod: number
  schedule: SimTeam[]
  games: WeekGame[]
  phase:
    | 'pick_team'
    | 'sim_1_5'
    | 'week6_adjust'
    | 'sim_6_11'
    | 'week12_primetime'
    | 'sim_13_17'
    | 'playoff_live'
    | 'complete'
  pendingDecision: SeasonDecision | null
  activePlayoff: ActivePlayoffGame | null
  lastFlash: { tone: 'good' | 'gold' | 'warn'; title: string; body: string } | null
  // Season totals
  regWins: number
  regLosses: number
  playoffWins: number
  playoffLosses: number
  seed: number | null
  madePlayoffs: boolean
  wonSuperBowl: boolean
  playoffFinish: string
  // Totals across the 17-game regular season
  t1: number
  t2: number
  t3: number
  t4: number
  t5: number
  // Team offers & rivals
  teamOffers: [SimTeam, SimTeam, SimTeam]
  week12Opp: SimTeam
  playoffOpp: SimTeam
}

const HISTORIC_BEST_SEASONS: Record<BuildPosition, BestSeasonEntry[]> = {
  QB: [
    { name: 'Peyton Manning', yearTeam: '2013 DEN', statLine: '5,477 YDS · 55 TD · MVP', score: 98 },
    { name: 'Tom Brady', yearTeam: '2007 NE', statLine: '4,806 YDS · 50 TD · 16–0 · MVP', score: 96 },
    { name: 'Patrick Mahomes', yearTeam: '2018 KC', statLine: '5,097 YDS · 50 TD · MVP', score: 93 },
    { name: 'Aaron Rodgers', yearTeam: '2011 GB', statLine: '4,643 YDS · 45 TD · 122.5 RTG', score: 91 },
    { name: 'Dan Marino', yearTeam: '1984 MIA', statLine: '5,084 YDS · 48 TD · MVP', score: 88 },
    { name: 'Lamar Jackson', yearTeam: '2024 BAL', statLine: '4,172 PASS · 915 RUSH · 45 TD', score: 86 },
    { name: 'Kurt Warner', yearTeam: '1999 STL', statLine: '4,353 YDS · 41 TD · SB MVP', score: 84 },
    { name: 'Drew Brees', yearTeam: '2011 NO', statLine: '5,476 YDS · 46 TD · 71.2%', score: 81 },
    { name: 'Joe Burrow', yearTeam: '2024 CIN', statLine: '4,918 YDS · 43 TD · 9 INT', score: 77 },
    { name: 'Josh Allen', yearTeam: '2020 BUF', statLine: '4,544 PASS · 45 TOT TD', score: 74 },
  ],
  WR: [
    { name: 'Cooper Kupp', yearTeam: '2021 LAR', statLine: '145 REC · 1,947 YDS · 16 TD · SB MVP', score: 98 },
    { name: 'Jerry Rice', yearTeam: '1995 SF', statLine: '122 REC · 1,848 YDS · 15 TD', score: 95 },
    { name: 'Randy Moss', yearTeam: '2007 NE', statLine: '98 REC · 1,493 YDS · 23 TD', score: 93 },
    { name: "Ja'Marr Chase", yearTeam: '2024 CIN', statLine: '127 REC · 1,708 YDS · 17 TD', score: 90 },
    { name: 'Calvin Johnson', yearTeam: '2012 DET', statLine: '122 REC · 1,964 YDS · 5 TD', score: 88 },
    { name: 'Tyreek Hill', yearTeam: '2023 MIA', statLine: '119 REC · 1,799 YDS · 13 TD', score: 86 },
    { name: 'Justin Jefferson', yearTeam: '2022 MIN', statLine: '128 REC · 1,809 YDS · OPOY', score: 84 },
    { name: 'Julio Jones', yearTeam: '2015 ATL', statLine: '136 REC · 1,871 YDS · 8 TD', score: 81 },
    { name: 'Antonio Brown', yearTeam: '2015 PIT', statLine: '136 REC · 1,834 YDS · 10 TD', score: 78 },
    { name: 'Michael Thomas', yearTeam: '2019 NO', statLine: '149 REC · 1,725 YDS · OPOY', score: 75 },
  ],
  RB: [
    { name: 'LaDainian Tomlinson', yearTeam: '2006 SD', statLine: '1,815 RUSH · 31 TOT TD · MVP', score: 98 },
    { name: 'Saquon Barkley', yearTeam: '2024 PHI', statLine: '2,005 RUSH YDS · 15 TD · SB Champ', score: 95 },
    { name: 'Terrell Davis', yearTeam: '1998 DEN', statLine: '2,008 RUSH · 21 TD · MVP · SB', score: 94 },
    { name: 'Marshall Faulk', yearTeam: '2000 STL', statLine: '2,189 SCRIM · 26 TD · MVP', score: 91 },
    { name: 'Christian McCaffrey', yearTeam: '2019 CAR', statLine: '1,387 RUSH · 1,005 REC · 19 TD', score: 88 },
    { name: 'Adrian Peterson', yearTeam: '2012 MIN', statLine: '2,097 RUSH YDS · 12 TD · MVP', score: 86 },
    { name: 'Barry Sanders', yearTeam: '1997 DET', statLine: '2,053 RUSH YDS · 14 TD · MVP', score: 84 },
    { name: 'Eric Dickerson', yearTeam: '1984 LAR', statLine: '2,105 RUSH YDS · 14 TD', score: 82 },
    { name: 'Derrick Henry', yearTeam: '2020 TEN', statLine: '2,027 RUSH YDS · 17 TD · OPOY', score: 79 },
    { name: 'Priest Holmes', yearTeam: '2003 KC', statLine: '1,420 RUSH · 27 RUSH TD', score: 75 },
  ],
  DEF: [
    { name: 'Lawrence Taylor', yearTeam: '1986 NYG', statLine: '20.5 SCK · 105 TKL · MVP · SB', score: 98 },
    { name: 'J.J. Watt', yearTeam: '2014 HOU', statLine: '20.5 SCK · 29 TFL · 5 TD · DPOY', score: 96 },
    { name: 'Aaron Donald', yearTeam: '2018 LAR', statLine: '20.5 SCK · 25 TFL · 4 FF · DPOY', score: 93 },
    { name: 'Ray Lewis', yearTeam: '2000 BAL', statLine: '137 TKL · 2 INT · DPOY · SB MVP', score: 91 },
    { name: 'T.J. Watt', yearTeam: '2021 PIT', statLine: '22.5 SCK · 21 TFL · 5 FF · DPOY', score: 89 },
    { name: 'Reggie White', yearTeam: '1987 PHI', statLine: '21.0 SCK · 76 TKL · DPOY', score: 87 },
    { name: 'Deion Sanders', yearTeam: '1994 SF', statLine: '6 INT · 3 TD · DPOY · SB Champ', score: 84 },
    { name: 'Ed Reed', yearTeam: '2004 BAL', statLine: '9 INT · 358 YDS · DPOY', score: 82 },
    { name: 'Michael Strahan', yearTeam: '2001 NYG', statLine: '22.5 SCK · 6 FF · DPOY', score: 79 },
    { name: 'Myles Garrett', yearTeam: '2023 CLE', statLine: '14.0 SCK · 17 TFL · 4 FF · DPOY', score: 75 },
  ],
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1))
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function realisticScore(base: number): number {
  const raw = Math.max(3, Math.round(base + rand(-10, 11)))
  return raw === 4 ? 6 : raw
}

function avg(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / (arr.length || 1)
}

function buildTeamDecision(offers: [SimTeam, SimTeam, SimTeam], league: LeagueId): SeasonDecision {
  const isCfb = league === 'cfb'
  return {
    id: 'pick_team',
    category: 'team',
    eyebrow: isCfb ? 'PRESEASON · COMMIT TO YOUR COLLEGE PROGRAM' : 'PRESEASON · SIGN WITH YOUR NFL TEAM',
    title: isCfb ? 'Choose Your College Football Program' : 'Choose Where You Play This Season',
    prompt: isCfb
      ? 'Three major CFB programs want you to headline their roster this fall. Pick the best fit for your chase at the Heisman & Greatest Season Ever:'
      : 'Three NFL front offices want you to headline their roster this season. Pick the best fit for your chase at the Greatest Season Ever:',
    choices: [
      {
        id: 'contender',
        label: offers[0].name,
        tag: isCfb ? 'NATIONAL TITLE CONTENDER' : 'SUPER BOWL CONTENDER',
        detail: isCfb
          ? 'Loaded powerhouse built to stack wins and make a deep CFP National Championship run.'
          : 'Loaded roster built to stack wins and make a deep January Lombardi run.',
        badge: '86 Team PWR · Balanced Usage',
        teamPreview: offers[0],
      },
      {
        id: 'volume',
        label: offers[1].name,
        tag: 'HIGH-OCTANE SCHEME',
        detail: 'Aggressive play-calling built entirely around feeding you massive weekly stats.',
        badge: '+12% Stat Volume · 81 Team PWR',
        teamPreview: offers[1],
      },
      {
        id: 'underdog',
        label: offers[2].name,
        tag: isCfb ? 'DARK-HORSE PROGRAM' : 'DARK-HORSE FRANCHISE',
        detail: isCfb
          ? 'Carry an underdog squad into the 12-Team CFP for huge Heisman & clutch narrative juice.'
          : 'Carry an underdog squad to the playoffs for huge MVP & clutch narrative juice.',
        badge: '+5 Clutch · +8% Stats · 78 PWR',
        teamPreview: offers[2],
      },
    ],
  }
}

function buildWeek6Decision(state: SingleSeasonState): SeasonDecision {
  const weakestIdx = state.scores.reduce((w, v, i) => (v < state.scores[w] ? i : w), 0)
  const weakTrait = state.traits[weakestIdx]
  return {
    id: 'week6_adjust',
    category: 'strategy',
    eyebrow: `WEEK 6 ADJUSTMENT · CURRENTLY ${state.regWins}–${state.regLosses}`,
    title: 'Defenses Are Keying on You — How Do You Counter?',
    prompt: `Through 5 weeks, opposing coordinators have built their entire game plan around stopping ${state.playerName}. Choose your midseason adjustment:`,
    choices: [
      {
        id: 'attack',
        label: 'Unleash Aggressive Big-Play Mode',
        tag: 'STAT EXPLOSION',
        detail: 'Push the ball downfield / attack every snap for massive MVP numbers.',
        badge: '+10% Stat Volume',
      },
      {
        id: 'team_first',
        label: 'Play Smart, Mistake-Free Football',
        tag: 'WINNING FORMULA',
        detail: 'Protect the ball and execute the game plan to lock up a top playoff seed.',
        badge: '+4 Team Win Edge',
      },
      {
        id: 'fix_weakness',
        label: `Shore Up ${weakTrait?.label ?? 'Weakest Trait'}`,
        tag: 'EXTRA FILM & LAB',
        detail: `Upgrade your weakest attribute (${weakTrait?.short} ${state.scores[weakestIdx]} → ${Math.min(99, state.scores[weakestIdx] + 6)}) for Weeks 6–17.`,
        badge: `+6 ${weakTrait?.short ?? 'TRAIT'}`,
      },
    ],
  }
}

/**
 * Shared play-call odds calculator: lower base percentages with genuine positive (+)
 * AND negative (-) impact from your player's actual rating (baseline = 86).
 */
function calcRatingOdds(
  basePct: number,
  rating: number,
  scale = 1.45,
  extraMod = 0,
  minPct = 10,
  maxPct = 68,
): { pct: number; delta: number; badge: string; tone: 'pos' | 'neg' | 'neutral' } {
  const delta = Math.round((rating - 86) * scale)
  const pct = clamp(Math.round(basePct + delta + extraMod), minPct, maxPct)
  const sign = delta > 0 ? `+${delta}%` : delta < 0 ? `${delta}%` : '0%'
  const tone: 'pos' | 'neg' | 'neutral' = delta >= 4 ? 'pos' : delta <= -4 ? 'neg' : 'neutral'
  return { pct, delta, badge: `${pct}% Odds (${sign} rating)`, tone }
}

function week12PlayOdds(state: SingleSeasonState, choiceId: string) {
  const a = state.scores
  const cMod = state.clutchMod * 0.45
  let r = avg(a)
  if (state.pos === 'QB') {
    r = choiceId === 'c1' ? (a[0] + a[7]) / 2 : choiceId === 'c2' ? (a[2] + a[5]) / 2 : (a[1] + a[3] + a[4]) / 3
  } else if (state.pos === 'WR') {
    r = choiceId === 'c1' ? (a[3] + a[5]) / 2 : choiceId === 'c2' ? (a[0] + a[1] + a[7]) / 3 : (a[2] + a[4] + a[6]) / 3
  } else if (state.pos === 'RB') {
    r = choiceId === 'c1' ? (a[2] + a[6]) / 2 : choiceId === 'c2' ? (a[0] + a[1] + a[3]) / 3 : (a[4] + a[7]) / 2
  } else {
    r = choiceId === 'c1' ? (a[0] + a[5]) / 2 : choiceId === 'c2' ? (a[3] + a[7]) / 2 : (a[2] + a[4] + a[6]) / 3
  }
  return calcRatingOdds(42, r, 1.5, cMod, 12, 68)
}

function buildWeek12Decision(state: SingleSeasonState): SeasonDecision {
  const a = state.scores
  const opp = state.week12Opp
  const o1 = week12PlayOdds(state, 'c1')
  const o2 = week12PlayOdds(state, 'c2')
  const isCfb = state.league === 'cfb'
  const o3 = week12PlayOdds(state, 'c3')
  const bug: SeasonScorebug = {
    stage: isCfb ? 'SATURDAY NIGHT PRIMETIME' : 'SUNDAY NIGHT FOOTBALL',
    clock: 'Q4 · 0:46',
    situation: '4TH & 3 · OPP 26',
    usScore: 21,
    oppScore: 24,
    opponent: opp,
  }
  const ptPrefix = isCfb ? 'Primetime' : 'SNF'

  if (state.pos === 'QB') {
    return {
      id: 'week12_primetime',
      category: 'clutch',
      eyebrow: `WEEK 12 PRIMETIME · ${state.regWins}–${state.regLosses} VS ${opp.abbr}`,
      title: `${ptPrefix} Game-Winning Drive — Call the Play`,
      prompt: `National TV spotlight against ${opp.name}. Down 3 with 46 seconds left — lean on your strongest ratings:`,
      scorebug: bug,
      choices: [
        { id: 'c1', label: 'Deep Seam Shot to the End Zone', tag: `USES ${a[0]} ARM · ${a[7]} REL`, detail: 'Rip a laser over the linebacker straight into the back pylon.', badge: o1.badge, badgeTone: o1.tone },
        { id: 'c2', label: 'Designed QB Rollout & Scramble', tag: `USES ${a[2]} MOB · ${a[5]} PLY`, detail: 'Break contain on the edge and race the safety to the marker.', badge: o2.badge, badgeTone: o2.tone },
        { id: 'c3', label: 'Audible to Back-Shoulder Fade', tag: `USES ${a[1]} ACC · ${a[4]} CLT`, detail: 'Read the blitz pre-snap and drop a perfect touch pass.', badge: o3.badge, badgeTone: o3.tone },
      ],
    }
  }
  if (state.pos === 'WR') {
    return {
      id: 'week12_primetime',
      category: 'clutch',
      eyebrow: `WEEK 12 PRIMETIME · ${state.regWins}–${state.regLosses} VS ${opp.abbr}`,
      title: `${ptPrefix} Spotlight — Demand the Ball on 4th Down`,
      prompt: `The ${opp.name} roll double coverage toward you with 46 seconds left. Tell your QB what route to throw:`,
      scorebug: bug,
      choices: [
        { id: 'c1', label: 'Back-Pylon Jump Ball', tag: `USES ${a[3]} 50/50 · ${a[5]} CLT`, detail: 'Sky over two defenders for a jaw-dropping primetime Moss.', badge: o1.badge, badgeTone: o1.tone },
        { id: 'c2', label: 'Double-Move Post Burner', tag: `USES ${a[0]} SPD · ${a[1]} RTE`, detail: 'Freeze the corner and blow past safety help for 6.', badge: o2.badge, badgeTone: o2.tone },
        { id: 'c3', label: 'Quick Slant & YAC Surge', tag: `USES ${a[4]} YAC · ${a[6]} PRS`, detail: 'Beat the press jam and power through tacklers to the end zone.', badge: o3.badge, badgeTone: o3.tone },
      ],
    }
  }
  if (state.pos === 'RB') {
    return {
      id: 'week12_primetime',
      category: 'clutch',
      eyebrow: `WEEK 12 PRIMETIME · ${state.regWins}–${state.regLosses} VS ${opp.abbr}`,
      title: `${ptPrefix} Crunch Time — Ball in Your Belly`,
      prompt: `${opp.name} stack the box with 46 seconds left. Coach puts the game in your hands:`,
      scorebug: { ...bug, situation: '4TH & 2 · OPP 9' },
      choices: [
        { id: 'c1', label: 'Power Straight Up the Gut', tag: `USES ${a[2]} PWR · ${a[6]} BAL`, detail: 'Lower your shoulder and run straight through the Mike LB.', badge: o1.badge, badgeTone: o1.tone },
        { id: 'c2', label: 'Bounce Outside to the Pylon', tag: `USES ${a[0]} SPD · ${a[1]} ELU`, detail: 'Jump-cut behind the tackle and outrun the angle.', badge: o2.badge, badgeTone: o2.tone },
        { id: 'c3', label: 'Slip Out on a Texas Angle Route', tag: `USES ${a[4]} REC · ${a[7]} BLK`, detail: 'Fake pass-pro, release into space, and walk into the end zone.', badge: o3.badge, badgeTone: o3.tone },
      ],
    }
  }
  return {
    id: 'week12_primetime',
    category: 'clutch',
    eyebrow: `WEEK 12 PRIMETIME · ${state.regWins}–${state.regLosses} VS ${opp.abbr}`,
    title: `${ptPrefix} Goal-Line Stand — Make the Stop`,
    prompt: `${opp.name} are knocking on the door with 46 seconds left. Call the defensive audible:`,
    scorebug: { ...bug, usScore: 24, oppScore: 21, situation: '4TH & 3 · OWN 12' },
    choices: [
      { id: 'c1', label: 'Zero-Blitz Strip-Sack', tag: `USES ${a[0]} RSH · ${a[5]} CLUTCH`, detail: 'Time the snap count and blindside the quarterback.', badge: o1.badge, badgeTone: o1.tone },
      { id: 'c2', label: 'Jump the Out-Route for Pick-6', tag: `USES ${a[3]} COV · ${a[7]} HAWK`, detail: 'Bait the throw and take it the other way to ice the game.', badge: o2.badge, badgeTone: o2.tone },
      { id: 'c3', label: 'Blow Up the Crossing Route', tag: `USES ${a[2]} HIT · ${a[4]} IQ`, detail: 'Diagnose the mesh concept and stonewall the receiver short.', badge: o3.badge, badgeTone: o3.tone },
    ],
  }
}

/** Generates one realistic week's game result + individual numeric stats. */
function makeOneGame(
  state: SingleSeasonState,
  week: number,
  label: string,
  stage: 'regular' | 'playoff',
  opponent: SimTeam,
  forcedWin?: boolean,
  statBoost = 1,
): WeekGame {
  const ovr = avg(state.scores)
  const impact = state.pos === 'QB' ? 0.48 : state.pos === 'DEF' ? 0.34 : 0.32
  const squad = state.teamSupport * (1 - impact) + ovr * impact
  const oppStr = stage === 'playoff' ? rand(82, 90) : rand(73, 89)
  const winProb = clamp(0.49 + (squad - oppStr) * 0.032 + state.clutchMod * 0.006, 0.18, 0.84)
  const won = forcedWin !== undefined ? forcedWin : Math.random() < winProb

  let usScore = realisticScore(21 + (ovr - 82) * 0.36 + (won ? 4 : -4))
  let oppScore = realisticScore(21 - (state.pos === 'DEF' ? (ovr - 82) * 0.3 : 0) + (won ? -4 : 4))
  let ot = false
  if (usScore === oppScore) {
    ot = true
    if (won) usScore += 3
    else oppScore += 3
  } else if (won && usScore < oppScore) {
    ;[usScore, oppScore] = [oppScore, usScore]
  } else if (!won && usScore > oppScore) {
    ;[usScore, oppScore] = [oppScore, usScore]
  }

  const a = state.scores
  const mult = (won ? 1.06 : 0.92) * (1 + state.usageMod * 0.01) * statBoost
  let g1 = 0
  let g2 = 0
  let g3 = 0
  let g4 = 0
  let g5 = 0
  let playerLine = ''

  if (state.pos === 'QB') {
    const passSkill = (a[0] + a[1] + a[3] + a[6] + a[7]) / 5
    const mobSkill = (a[2] + a[5]) / 2
    g1 = Math.round(clamp((188 + (passSkill - 73) * 5.2 + rand(-58, 76)) * mult, 130, 460)) // Pass YDS
    g2 = clamp(Math.round(((passSkill - 71) / 11.5 + rand(-0.6, 1.35)) * mult), 0, 5) // Pass TD
    g3 = Math.random() < clamp(0.46 - (a[1] + a[3] - 140) * 0.0065, 0.07, 0.5) ? (Math.random() < 0.22 ? 2 : 1) : 0 // INT
    g4 = Math.round(clamp((6 + Math.max(0, mobSkill - 70) * 2.1 + rand(-10, 22)) * mult, 0, 118)) // Rush YDS
    g5 = Math.round(clamp(59 + (a[1] + a[7] - 150) * 0.3 + rand(-5, 5), 52, 82)) // Comp %
    playerLine = `${g1} PASS YDS, ${g2} TD${g3 > 0 ? `, ${g3} INT` : ''}${g4 >= 30 ? ` · ${g4} RUSH` : ''}`
  } else if (state.pos === 'WR') {
    const routeHands = (a[1] + a[2] + a[6]) / 3
    const bigPlay = (a[0] + a[3] + a[4] + a[7]) / 4
    g1 = clamp(Math.round((3.8 + (routeHands - 73) * 0.16 + rand(-1.8, 2.6)) * mult), 2, 14) // REC
    g2 = Math.round(clamp((48 + (bigPlay - 73) * 2.4 + (routeHands - 73) * 1.1 + rand(-24, 42)) * mult, 22, 225)) // REC YDS
    g3 = Math.random() < clamp(0.28 + (a[3] + a[5] - 148) * 0.011, 0.14, 0.78) ? (Math.random() < 0.24 ? 2 : 1) : 0 // REC TD
    g4 = Math.round(g2 * clamp(0.28 + (a[4] - 75) * 0.009, 0.22, 0.54)) // YAC
    g5 = g2 >= 100 ? randInt(2, 4) : g2 >= 60 ? randInt(1, 2) : 0 // 20+ plays
    playerLine = `${g1} REC, ${g2} YDS${g3 > 0 ? `, ${g3} TD` : ''}`
  } else if (state.pos === 'RB') {
    const rushSkill = (a[0] + a[1] + a[2] + a[3] + a[6]) / 5
    g1 = Math.round(clamp((50 + (rushSkill - 73) * 2.85 + rand(-26, 44)) * mult, 24, 215)) // RUSH YDS
    g2 = Math.random() < clamp(0.34 + (a[2] + a[6] - 148) * 0.011, 0.15, 0.8) ? (Math.random() < 0.28 ? 2 : 1) : 0 // RUSH TD
    g3 = Math.round(clamp((10 + Math.max(0, a[4] - 68) * 1.65 + rand(-12, 24)) * mult, 0, 96)) // REC YDS
    g4 = Math.random() < clamp((a[4] - 74) * 0.012, 0.03, 0.34) ? 1 : 0 // REC TD
    g5 = clamp(Math.round((14 + (a[5] - 75) * 0.22 + rand(-3, 4)) * mult), 8, 28) // Carries
    playerLine = `${g1} RUSH YDS${g2 > 0 ? `, ${g2} TD` : ''}${g3 >= 25 ? ` · ${g3} REC` : ''}`
  } else {
    const tackSkill = (a[2] + a[4] + a[6]) / 3
    const covSkill = (a[3] + a[7]) / 2
    g1 = clamp(Math.round((3.6 + (tackSkill - 73) * 0.19 + rand(-2, 3.5)) * mult), 2, 15) // TKL
    const sckChance = clamp((a[0] - 64) * 0.022 * mult, 0.05, 0.78)
    g2 = Math.random() < sckChance ? (Math.random() < 0.28 ? 2 : Math.random() < 0.25 ? 1.5 : 1) : 0 // SCK
    g3 = Math.random() < clamp((covSkill - 70) * 0.015 * mult, 0.03, 0.44) ? 1 : 0 // INT
    g4 = Math.random() < clamp(((a[2] + a[5]) / 2 - 74) * 0.013, 0.04, 0.34) ? 1 : 0 // FF
    g5 = clamp(Math.round(g2 + (Math.random() < 0.45 ? 1 : 0)), 0, 4) // TFL
    const parts = [`${g1} TKL`]
    if (g2 > 0) parts.push(`${g2} SCK`)
    if (g3 > 0) parts.push(`${g3} INT`)
    if (g4 > 0) parts.push(`${g4} FF`)
    playerLine = parts.join(', ')
  }

  return { week, label, stage, opponent, usScore, oppScore, won, ot, playerLine, g1, g2, g3, g4, g5 }
}

function appendGame(state: SingleSeasonState, game: WeekGame): SingleSeasonState {
  const isReg = game.stage === 'regular'
  return {
    ...state,
    games: [...state.games, game],
    regWins: state.regWins + (isReg && game.won ? 1 : 0),
    regLosses: state.regLosses + (isReg && !game.won ? 1 : 0),
    playoffWins: state.playoffWins + (!isReg && game.won ? 1 : 0),
    playoffLosses: state.playoffLosses + (!isReg && !game.won ? 1 : 0),
    t1: state.t1 + (isReg ? game.g1 : 0),
    t2: state.t2 + (isReg ? game.g2 : 0),
    t3: state.t3 + (isReg ? game.g3 : 0),
    t4: state.t4 + (isReg ? game.g4 : 0),
    t5: state.t5 + (isReg ? game.g5 : 0),
  }
}

const AFC_ABBRS = new Set([
  'BUF', 'MIA', 'NE', 'NYJ',
  'BAL', 'CIN', 'CLE', 'PIT',
  'HOU', 'IND', 'JAX', 'TEN',
  'DEN', 'KC', 'LV', 'LAC',
])

const isAfc = (t: SimTeam) => AFC_ABBRS.has(t.abbr.toUpperCase())

/**
 * Picks 4 strictly unique, conference-accurate playoff opponents:
 * [WC (same conf), DIV (same conf), CONF (same conf), SB (opposite conf)].
 */
function buildPlayoffBracketOpps(
  chosen: SimTeam,
  allCandidates: SimTeam[],
  league: LeagueId = 'nfl',
): [SimTeam, SimTeam, SimTeam, SimTeam] {
  const uniqueMap = new Map<string, SimTeam>()
  for (const t of allCandidates) {
    if (t.id !== chosen.id && !uniqueMap.has(t.id)) uniqueMap.set(t.id, t)
  }
  const others = shuffle([...uniqueMap.values()])
  if (league === 'cfb') {
    return [
      others[0] ?? chosen,
      others[1] ?? others[0] ?? chosen,
      others[2] ?? others[0] ?? chosen,
      others[3] ?? others[0] ?? chosen,
    ]
  }
  const chosenAfc = isAfc(chosen)
  const sameConf = others.filter((t) => isAfc(t) === chosenAfc)
  const oppConf = others.filter((t) => isAfc(t) !== chosenAfc)

  const used = new Set<string>()
  const take = (preferred: SimTeam[], fallback: SimTeam[]): SimTeam => {
    const hit =
      preferred.find((t) => !used.has(t.id)) ??
      fallback.find((t) => !used.has(t.id)) ??
      others[0] ??
      chosen
    used.add(hit.id)
    return hit
  }

  const wc = take(sameConf, others)
  const div = take(sameConf, others)
  const conf = take(sameConf, others)
  const sb = take(oppConf, others)
  return [wc, div, conf, sb]
}

/** Initializes a brand-new 1-season BuildAPlayer run at Step 1 (Pick Your Team/School). */
export function initSingleSeason(
  pos: BuildPosition,
  playerName: string,
  traits: TraitDef[],
  scores: number[],
  sourcePlayers: string[],
  allTeams: SimTeam[],
  league: LeagueId = 'nfl',
): SingleSeasonState {
  const fallback: SimTeam[] = league === 'cfb'
    ? [
        { id: '61', abbr: 'UGA', name: 'Georgia Bulldogs', logo: '', color: '#ba0c2f' },
        { id: '194', abbr: 'OSU', name: 'Ohio State Buckeyes', logo: '', color: '#bb0000' },
        { id: '333', abbr: 'ALA', name: 'Alabama Crimson Tide', logo: '', color: '#9e1b32' },
        { id: '251', abbr: 'TEX', name: 'Texas Longhorns', logo: '', color: '#bf5700' },
        { id: '2483', abbr: 'ORE', name: 'Oregon Ducks', logo: '', color: '#154733' },
        { id: '130', abbr: 'MICH', name: 'Michigan Wolverines', logo: '', color: '#00274c' },
      ]
    : [
        { id: '25', abbr: 'SF', name: 'San Francisco 49ers', logo: '', color: '#aa0000' },
        { id: '12', abbr: 'KC', name: 'Kansas City Chiefs', logo: '', color: '#e31837' },
        { id: '2', abbr: 'BUF', name: 'Buffalo Bills', logo: '', color: '#00338d' },
        { id: '21', abbr: 'PHI', name: 'Philadelphia Eagles', logo: '', color: '#004c54' },
        { id: '33', abbr: 'BAL', name: 'Baltimore Ravens', logo: '', color: '#241773' },
        { id: '8', abbr: 'DET', name: 'Detroit Lions', logo: '', color: '#0076b6' },
      ]
  const pool = shuffle(allTeams.length >= 6 ? allTeams : fallback)
  const offers: [SimTeam, SimTeam, SimTeam] = [pool[0], pool[1], pool[2]]
  const rest = pool.slice(3)
  const schedule: SimTeam[] = []
  for (let i = 0; i < 21; i++) schedule.push(rest[i % rest.length] ?? pool[0])

  return {
    league,
    pos,
    playerName: playerName.trim() || `My Built ${pos}`,
    traits,
    scores: [...scores],
    sourcePlayers: [...sourcePlayers],
    ovr: avg(scores),
    team: null,
    teamSupport: 81,
    usageMod: 0,
    clutchMod: 0,
    schedule,
    games: [],
    phase: 'pick_team',
    pendingDecision: buildTeamDecision(offers, league),
    activePlayoff: null,
    lastFlash: null,
    regWins: 0,
    regLosses: 0,
    playoffWins: 0,
    playoffLosses: 0,
    seed: null,
    madePlayoffs: false,
    wonSuperBowl: false,
    playoffFinish: 'In Progress',
    t1: 0,
    t2: 0,
    t3: 0,
    t4: 0,
    t5: 0,
    teamOffers: offers,
    week12Opp: schedule[11] ?? pool[0],
    playoffOpp: schedule[19] ?? pool[1],
  }
}

const PLAYOFF_STAGE_TITLE: Record<'WC' | 'DIV' | 'CONF' | 'SB', string> = {
  WC: 'WILD CARD ROUND',
  DIV: 'DIVISIONAL ROUND',
  CONF: 'CONFERENCE CHAMPIONSHIP',
  SB: '🏆 SUPER BOWL',
}

const CFB_PLAYOFF_STAGE_TITLE: Record<'WC' | 'DIV' | 'CONF' | 'SB', string> = {
  WC: 'CFP FIRST ROUND',
  DIV: 'CFP QUARTERFINAL',
  CONF: 'CFP SEMIFINAL',
  SB: '🏆 NATIONAL CHAMPIONSHIP',
}

const stageTitleFor = (league: LeagueId, stage: 'WC' | 'DIV' | 'CONF' | 'SB') =>
  league === 'cfb' ? CFB_PLAYOFF_STAGE_TITLE[stage] : PLAYOFF_STAGE_TITLE[stage]

function fmtClock(min: number, sec: number): string {
  return `${min}:${String(sec).padStart(2, '0')}`
}

/** Splits a quarter's scoring into 2–3 realistic timed NFL broadcast beats (e.g. 10:42, 4:18, 0:00). */
function buildQuarterBeats(
  quarter: number,
  usPts: number,
  oppPts: number,
  playerName: string,
  pos: BuildPosition,
  usAbbr: string,
  oppAbbr: string,
  customHighlight?: string,
): PlayoffBeat[] {
  const qTag = quarter <= 4 ? `Q${quarter}` : 'OT'
  const beats: PlayoffBeat[] = []

  // Split points into realistic NFL scoring drives (7s and 3s)
  const splitDrives = (pts: number): number[] => {
    if (pts <= 0) return []
    if (pts === 3) return [3]
    if (pts === 6) return [6]
    if (pts === 7) return [7]
    if (pts === 10) return [7, 3]
    if (pts === 13) return [7, 6]
    if (pts === 14) return [7, 7]
    if (pts === 17) return [7, 7, 3]
    return [7, pts - 7]
  }

  const usDrives = splitDrives(usPts)
  const oppDrives = splitDrives(oppPts)

  const slots = [
    fmtClock(randInt(9, 12), randInt(10, 55)),
    fmtClock(randInt(4, 7), randInt(10, 55)),
    fmtClock(randInt(0, 2), randInt(12, 55)),
  ]

  const usScoreText = (pts: number) => {
    if (pts >= 6) {
      if (pos === 'QB') return `${playerName} fires a touchdown strike — ${usAbbr} scores (+${pts})!`
      if (pos === 'WR') return `${playerName} hauls in a touchdown catch for ${usAbbr} (+${pts})!`
      if (pos === 'RB') return `${playerName} punches into the end zone for ${usAbbr} (+${pts})!`
      return `${playerName} forces a turnover setup & ${usAbbr} punches in a TD (+${pts})!`
    }
    return `${usAbbr} caps a steady drive with a field goal (+3).`
  }

  const oppScoreText = (pts: number) =>
    pts >= 6
      ? `${oppAbbr} marches downfield for a touchdown (+${pts}).`
      : `${oppAbbr} settles for a field goal (+3).`

  const combined: { side: 'us' | 'opp'; pts: number }[] = []
  const maxLen = Math.max(usDrives.length, oppDrives.length)
  for (let i = 0; i < maxLen; i++) {
    if (i < usDrives.length) combined.push({ side: 'us', pts: usDrives[i] })
    if (i < oppDrives.length) combined.push({ side: 'opp', pts: oppDrives[i] })
  }

  if (combined.length === 0) {
    beats.push({
      quarter,
      clock: slots[1],
      usDelta: 0,
      oppDelta: 0,
      note: `${qTag} ${slots[1]} · Defensive battle — ${pos === 'DEF' ? `${playerName} blows up 3rd down` : 'both defenses force punts'}.`,
    })
  } else {
    combined.slice(0, 3).forEach((ev, idx) => {
      const clk = slots[Math.min(idx, slots.length - 1)]
      const text =
        idx === combined.length - 1 && customHighlight
          ? customHighlight
          : ev.side === 'us'
            ? usScoreText(ev.pts)
            : oppScoreText(ev.pts)
      beats.push({
        quarter,
        clock: clk,
        usDelta: ev.side === 'us' ? ev.pts : 0,
        oppDelta: ev.side === 'opp' ? ev.pts : 0,
        note: `${qTag} ${clk} · ${text}`,
      })
    })
    // If more than 3 scores happened in a wild quarter, fold remaining points into the last beat
    for (let j = 3; j < combined.length; j++) {
      const extra = combined[j]
      const last = beats[beats.length - 1]
      if (extra.side === 'us') last.usDelta += extra.pts
      else last.oppDelta += extra.pts
    }
  }

  // Quarter-end clock marker (0:00)
  beats.push({
    quarter,
    clock: '0:00',
    usDelta: 0,
    oppDelta: 0,
    note:
      quarter === 2
        ? 'HALFTIME · Teams head to the locker room.'
        : quarter === 4
          ? 'Q4 0:00 · Regulation clock hits zero!'
          : quarter === 5
            ? 'OT 0:00 · Overtime concludes!'
            : `End of Q${quarter}.`,
  })

  return beats
}

/** Generates quarter points with authentic NFL variance — including real blowouts in either direction! */
function scriptQuarterPts(bias: number): number {
  const r = Math.random() + bias
  if (r < 0.24) return 0
  if (r < 0.48) return 3
  if (r < 0.78) return 7
  if (r < 0.91) return 10
  return 14
}

/** Sums revealed beats up to beatIdx into [Q1, Q2, Q3, Q4, OT?] quarter totals. */
export function getPlayoffLiveTotals(po: ActivePlayoffGame): {
  usQ: (number | null)[]
  oppQ: (number | null)[]
  usTotal: number
  oppTotal: number
  currentQuarter: number
  currentClock: string
} {
  const shown = po.beats.slice(0, po.beatIdx)
  const maxQ = po.ot ? 5 : 4
  const usQ: (number | null)[] = Array(maxQ).fill(null)
  const oppQ: (number | null)[] = Array(maxQ).fill(null)

  for (const b of shown) {
    const idx = b.quarter - 1
    if (idx < maxQ) {
      usQ[idx] = (usQ[idx] ?? 0) + b.usDelta
      oppQ[idx] = (oppQ[idx] ?? 0) + b.oppDelta
    }
  }

  const usTotal = shown.reduce((s, b) => s + b.usDelta, 0)
  const oppTotal = shown.reduce((s, b) => s + b.oppDelta, 0)
  const last = shown[shown.length - 1]
  return {
    usQ,
    oppQ,
    usTotal,
    oppTotal,
    currentQuarter: po.awaitingCall ? po.awaitingCall.quarter : (last?.quarter ?? 1),
    currentClock: po.awaitingCall ? po.awaitingCall.clock : (last?.clock ?? '15:00'),
  }
}

function earlyPlayoffOdds(state: SingleSeasonState, choiceId: string) {
  const a = state.scores
  const peak = Math.max(...a)
  const ovr = avg(a)
  const cMod = state.clutchMod * 0.4
  if (choiceId === 'go_big') return calcRatingOdds(40, peak, 1.45, cMod, 14, 66)
  if (choiceId === 'safe_fg') return calcRatingOdds(72, ovr, 0.9, 0, 52, 84)
  return calcRatingOdds(45, ovr, 1.4, cMod, 16, 65)
}

function latePlayoffOdds(state: SingleSeasonState, choiceId: string, margin: number) {
  const a = state.scores
  const peak = Math.max(...a)
  const ovr = avg(a)
  const cMod = state.clutchMod * 0.4
  const deficitPen = margin <= -15 ? -22 : margin <= -9 ? -10 : 0
  if (choiceId === 'takeover') return calcRatingOdds(40, peak, 1.45, cMod + deficitPen, 10, 66)
  if (choiceId === 'clinical') return calcRatingOdds(45, ovr, 1.4, cMod + deficitPen, 12, 65)
  // Gravity/Double-team scales with player rating too: elite stars pull doubles, lower-rated players don't!
  return calcRatingOdds(44, ovr, 1.15, deficitPen, 14, 60)
}

function buildEarlyPlayoffCall(
  state: SingleSeasonState,
  quarter: 1 | 2,
  opp: SimTeam,
): PlayoffCallPrompt {
  const a = state.scores
  const peak = Math.max(...a)
  const oBig = earlyPlayoffOdds(state, 'go_big')
  const oFg = earlyPlayoffOdds(state, 'safe_fg')
  const oTempo = earlyPlayoffOdds(state, 'tempo')
  const clock = quarter === 1 ? fmtClock(randInt(3, 6), randInt(10, 52)) : fmtClock(randInt(1, 2), randInt(12, 54))
  const isQ1 = quarter === 1

  return {
    quarter,
    clock,
    kind: 'early',
    eyebrow: isQ1
      ? `Q1 · ${clock} LEFT · 4TH & 2 AT ${opp.abbr} 36`
      : `Q2 · ${clock} LEFT · 2-MINUTE DRILL BEFORE HALFTIME`,
    title: isQ1
      ? `Set the Tone Early Against ${opp.name}`
      : `Steal Points Before Halftime vs ${opp.abbr}`,
    choices: [
      {
        id: 'go_big',
        label: isQ1 ? 'Go For It — Dial Up a Deep Shot' : 'Aggressive Touchdown Push',
        tag: `USES PEAK ${peak} ATTRIBUTE`,
        detail: 'Attack for a momentum-swinging touchdown (+7 pts & huge team energy).',
        badge: oBig.badge,
        badgeTone: oBig.tone,
      },
      {
        id: 'safe_fg',
        label: 'Play Smart & Take the Points',
        tag: `USES ${avg(a).toFixed(0)} OVR RANGE`,
        detail: 'Work into field-goal range and put clean points on the board (+3 FG).',
        badge: oFg.badge,
        badgeTone: oFg.tone,
      },
      {
        id: 'tempo',
        label: 'Hurry-Up No-Huddle Tempo',
        tag: `USES ${avg(a).toFixed(0)} OVERALL`,
        detail: `Wear down ${opp.abbr}’s defense early to boost scoring momentum for the whole game.`,
        badge: oTempo.badge,
        badgeTone: oTempo.tone,
      },
    ],
  }
}

function buildLatePlayoffCall(
  state: SingleSeasonState,
  quarter: 3 | 4,
  stage: 'WC' | 'DIV' | 'CONF' | 'SB',
  opp: SimTeam,
  margin: number,
): PlayoffCallPrompt {
  const a = state.scores
  const peak = Math.max(...a)
  const oTake = latePlayoffOdds(state, 'takeover', margin)
  const oClin = latePlayoffOdds(state, 'clinical', margin)
  const oTeam = latePlayoffOdds(state, 'trust_team', margin)
  const isCfb = state.league === 'cfb'
  const stageWord = stage === 'SB'
    ? (isCfb ? 'National Championship' : 'Super Bowl')
    : stage === 'CONF'
      ? (isCfb ? 'CFP Semifinal' : 'Conference Championship')
      : 'Playoff'

  const isMiracle = margin <= -15
  const isComeback = margin <= -9 && margin > -15
  const clock =
    quarter === 3
      ? fmtClock(randInt(3, 6), randInt(12, 52))
      : isMiracle
        ? '6:12'
        : isComeback
          ? '3:44'
          : '2:14'

  const title = isMiracle
    ? `Miracle Comeback Attempt (Down ${Math.abs(margin)}) vs ${opp.abbr}`
    : isComeback
      ? `Late Rally (Down ${Math.abs(margin)}) vs ${opp.abbr}`
      : quarter === 3
        ? `3rd-Quarter Momentum Swing vs ${opp.abbr}`
        : `2-Minute Warning — Decide the ${stageWord} vs ${opp.abbr}`

  return {
    quarter,
    clock,
    kind: 'late',
    eyebrow: `Q${quarter} · ${clock} LEFT · ${isMiracle ? 'ALL-OUT MIRACLE' : quarter === 3 ? 'PIVOTAL DRIVE' : 'CRUNCH TIME'}`,
    title,
    choices: [
      {
        id: 'takeover',
        label: isMiracle ? 'All-Out No-Huddle Air Raid' : 'Full Superstar Takeover Drive',
        tag: `USES PEAK ${peak} ATTRIBUTE`,
        detail: isMiracle
          ? `Push every snap downfield and pray for an all-time miracle comeback vs ${opp.abbr}.`
          : `Put ${state.team?.abbr ?? 'your team'} on your back and hunt a massive touchdown.`,
        badge: oTake.badge,
        badgeTone: oTake.tone,
      },
      {
        id: 'clinical',
        label: quarter === 3 ? 'Methodical 7-Minute Drive' : 'Ice-Cold 2-Minute Execution',
        tag: `USES ${avg(a).toFixed(0)} OVERALL`,
        detail: 'Play surgical, disciplined football to control the clock and seize control.',
        badge: oClin.badge,
        badgeTone: oClin.tone,
      },
      {
        id: 'trust_team',
        label: 'Draw Double Coverage & Trust Teammates',
        tag: `USES ${avg(a).toFixed(0)} STAR GRAVITY`,
        detail: `Use your gravity against ${opp.abbr} to spring teammates open on the decisive snap.`,
        badge: oTeam.badge,
        badgeTone: oTeam.tone,
      },
    ],
  }
}

/** Finalizes the playoff game once Q4 (and optional OT) beats have been built, logging it into state.games. */
function finalizePlayoffRecord(state: SingleSeasonState, po: ActivePlayoffGame): SingleSeasonState {
  const usAbbr = state.team?.abbr ?? 'US'
  let allBeats = [...po.beats]
  let totalUs = allBeats.reduce((s, b) => s + b.usDelta, 0)
  let totalOpp = allBeats.reduce((s, b) => s + b.oppDelta, 0)
  let ot = false

  if (totalUs === totalOpp) {
    ot = true
    const otWin = Math.random() < clamp(0.5 + po.scriptBias * 1.4, 0.3, 0.72)
    const usOt = otWin ? (Math.random() < 0.55 ? 6 : 3) : 0
    const oppOt = otWin ? 0 : (Math.random() < 0.55 ? 6 : 3)
    totalUs += usOt
    totalOpp += oppOt
    allBeats = [
      ...allBeats,
      {
        quarter: 5,
        clock: fmtClock(randInt(2, 7), randInt(10, 52)),
        usDelta: usOt,
        oppDelta: oppOt,
        note: otWin
          ? `OT · WALK-OFF! ${state.playerName} leads ${usAbbr} to the overtime game-winner (+${usOt})!`
          : `OT · ${po.opponent.abbr} drives downfield for the walk-off overtime score (+${oppOt}).`,
      },
      {
        quarter: 5,
        clock: '0:00',
        usDelta: 0,
        oppDelta: 0,
        note: 'OT FINAL · Overtime ends!',
      },
    ]
  }

  const won = totalUs > totalOpp
  const sampleGame = makeOneGame(
    state,
    18 + state.playoffWins + state.playoffLosses,
    po.stage,
    'playoff',
    po.opponent,
    won,
    won ? 1.12 : 0.94,
  )
  const finalGame: WeekGame = {
    ...sampleGame,
    usScore: totalUs,
    oppScore: totalOpp,
    won,
    ot,
  }

  const nextWithGame = appendGame(state, finalGame)
  const isCfb = state.league === 'cfb'
  const finishText = won
    ? (po.stage === 'SB'
      ? isCfb ? '🏆 National Champions' : '🏆 Super Bowl Champions'
      : `Won ${stageTitleFor(state.league, po.stage)}`)
    : isCfb
      ? (po.stage === 'WC' ? 'Lost CFP First Round'
        : po.stage === 'DIV' ? 'Lost CFP Quarterfinal'
          : po.stage === 'CONF' ? 'Lost CFP Semifinal'
            : 'Lost National Championship')
      : (po.stage === 'WC' ? 'Lost Wild Card'
        : po.stage === 'DIV' ? 'Lost Divisional Round'
          : po.stage === 'CONF' ? 'Lost Conf. Championship'
            : 'Lost Super Bowl')

  return {
    ...nextWithGame,
    wonSuperBowl: won && po.stage === 'SB',
    playoffFinish: finishText,
    activePlayoff: {
      ...po,
      beats: allBeats,
      quarterBuilt: ot ? 5 : 4,
      playerLine: finalGame.playerLine,
      won,
      ot,
    },
  }
}

/** Creates a live timed Playoff game starting at Q1 15:00 — choices can trigger in Q1, Q2, Q3, or Q4! */
function startPlayoffGame(state: SingleSeasonState, stage: 'WC' | 'DIV' | 'CONF' | 'SB'): SingleSeasonState {
  const stageIdx = stage === 'WC' ? 0 : stage === 'DIV' ? 1 : stage === 'CONF' ? 2 : 3
  const alreadyFaced = new Set(
    state.games.filter((g) => g.stage === 'playoff').map((g) => g.opponent.id),
  )
  if (state.team?.id) alreadyFaced.add(state.team.id)

  const scheduled = state.schedule[17 + stageIdx]
  const opp =
    scheduled && !alreadyFaced.has(scheduled.id)
      ? scheduled
      : [...state.schedule, ...state.teamOffers].find((t) => !alreadyFaced.has(t.id)) ??
        scheduled ??
        state.playoffOpp
  const ovr = avg(state.scores)
  const impact = state.pos === 'QB' ? 0.48 : state.pos === 'DEF' ? 0.34 : 0.32
  const squad = state.teamSupport * (1 - impact) + ovr * impact
  const oppStr = stage === 'WC' ? 83 : stage === 'DIV' ? 86 : stage === 'CONF' ? 88 : 90
  const baseDiff = (squad - oppStr) * 0.015

  // Authentic NFL Game Script: ~45% tight battle, ~30% strong lead, ~25% true blowout (either way!)
  const scriptRoll = Math.random()
  let scriptBias = baseDiff
  if (scriptRoll < 0.25) {
    const weDominate = Math.random() < clamp(0.5 + baseDiff * 2.2, 0.28, 0.74)
    scriptBias = weDominate ? 0.26 : -0.26
  } else if (scriptRoll < 0.55) {
    const weLead = Math.random() < clamp(0.5 + baseDiff * 1.8, 0.32, 0.7)
    scriptBias = weLead ? 0.13 : -0.13
  }

  const firstHalfCallQ: 1 | 2 = Math.random() < 0.45 ? 1 : 2
  const secondHalfCallQ: 3 | 4 = Math.random() < 0.45 ? 3 : 4
  const usAbbr = state.team?.abbr ?? 'US'

  // Build Q1's opening drive beat(s); if Q1 has the early call, pause mid-Q1!
  const usQ1 = scriptQuarterPts(scriptBias)
  const oppQ1 = scriptQuarterPts(-scriptBias)
  const q1Beats =
    firstHalfCallQ === 1
      ? [
          {
            quarter: 1,
            clock: fmtClock(randInt(9, 12), randInt(10, 52)),
            usDelta: 0,
            oppDelta: oppQ1 >= 7 ? 7 : oppQ1 >= 3 ? 3 : 0,
            note:
              oppQ1 >= 7
                ? `Q1 · ${opp.abbr} opens with a fast touchdown drive (+7).`
                : oppQ1 >= 3
                  ? `Q1 · ${opp.abbr} puts up an opening field goal (+3).`
                  : `Q1 · ${usAbbr} defense forces a quick 3-and-out to start the game!`,
          },
        ]
      : buildQuarterBeats(1, usQ1, oppQ1, state.playerName, state.pos, usAbbr, opp.abbr)

  return {
    ...state,
    phase: 'playoff_live',
    pendingDecision: null,
    activePlayoff: {
      stage,
      stageTitle: stageTitleFor(state.league, stage),
      opponent: opp,
      beats: q1Beats,
      beatIdx: 0,
      quarterBuilt: 1,
      firstHalfCallQ,
      secondHalfCallQ,
      earlyCallDone: false,
      lateCallDone: false,
      scriptBias,
      awaitingCall: null,
      playerLine: '',
      finished: false,
      won: false,
      ot: false,
    },
  }
}

/** Advances the live Playoff Clock by ONE broadcast beat, building quarters dynamically & pausing for Q1–Q4 choices! */
export function tickPlayoffQuarter(state: SingleSeasonState): SingleSeasonState {
  const po = state.activePlayoff
  if (!po || po.awaitingCall || po.finished) return state

  const nextIdx = po.beatIdx + 1

  // Still have already-built beats to display? Reveal the next beat!
  if (nextIdx < po.beats.length) {
    return {
      ...state,
      activePlayoff: { ...po, beatIdx: nextIdx },
    }
  }

  // Reveal the final beat of the current batch first before transitioning
  if (po.beatIdx < po.beats.length) {
    const shownState: ActivePlayoffGame = { ...po, beatIdx: po.beats.length }

    // 1. Mid-Q1 early call?
    if (po.quarterBuilt === 1 && po.firstHalfCallQ === 1 && !po.earlyCallDone) {
      return {
        ...state,
        activePlayoff: {
          ...shownState,
          awaitingCall: buildEarlyPlayoffCall(state, 1, po.opponent),
        },
      }
    }

    // 2. Mid-Q2 early call?
    if (po.quarterBuilt === 2 && po.firstHalfCallQ === 2 && !po.earlyCallDone) {
      return {
        ...state,
        activePlayoff: {
          ...shownState,
          awaitingCall: buildEarlyPlayoffCall(state, 2, po.opponent),
        },
      }
    }

    // 3. Mid-Q3 or End-of-Q3 late call?
    if (
      !po.lateCallDone &&
      ((po.quarterBuilt === 3 && po.secondHalfCallQ === 3) ||
        (po.quarterBuilt === 3 && po.secondHalfCallQ === 4))
    ) {
      const usNow = shownState.beats.reduce((s, b) => s + b.usDelta, 0)
      const oppNow = shownState.beats.reduce((s, b) => s + b.oppDelta, 0)
      const margin = usNow - oppNow

      // Close or trailing moderately -> trigger! Blowout AGAINST us (down 15+) -> only 15%! Up 14+ -> cruise!
      const shouldOfferLate =
        margin >= -10 && margin <= 12
          ? true
          : margin <= -11 && margin >= -14
            ? Math.random() < 0.6
            : margin <= -15
              ? Math.random() < 0.15
              : false

      if (shouldOfferLate) {
        return {
          ...state,
          activePlayoff: {
            ...shownState,
            awaitingCall: buildLatePlayoffCall(state, po.secondHalfCallQ, po.stage, po.opponent, margin),
          },
        }
      }
      // Skip late decision on blowouts so game finishes cleanly!
      const noCallPo: ActivePlayoffGame = { ...shownState, lateCallDone: true }
      return { ...state, activePlayoff: noCallPo }
    }

    // 4. Finished Q4 (and OT if any)? Mark game FINAL!
    if (po.quarterBuilt >= 4) {
      return {
        ...state,
        activePlayoff: { ...shownState, finished: true },
      }
    }

    return { ...state, activePlayoff: shownState }
  }

  // Otherwise, all beats up to quarterBuilt are already shown — check if a Q2 early call is due before starting Q3!
  if (po.quarterBuilt === 2 && po.firstHalfCallQ === 2 && !po.earlyCallDone) {
    return {
      ...state,
      activePlayoff: {
        ...po,
        awaitingCall: buildEarlyPlayoffCall(state, 2, po.opponent),
      },
    }
  }

  // Build the NEXT quarter now!
  const usAbbr = state.team?.abbr ?? 'US'
  const nextQ = po.quarterBuilt + 1

  if (nextQ === 2) {
    const usQ2 = scriptQuarterPts(po.scriptBias)
    const oppQ2 = scriptQuarterPts(-po.scriptBias)
    const q2Beats =
      po.firstHalfCallQ === 2 && !po.earlyCallDone
        ? [
            {
              quarter: 2,
              clock: fmtClock(randInt(7, 11), randInt(10, 52)),
              usDelta: usQ2 >= 7 ? 7 : usQ2 >= 3 ? 3 : 0,
              oppDelta: oppQ2 >= 7 ? 7 : oppQ2 >= 3 ? 3 : 0,
              note:
                usQ2 >= 7 && oppQ2 >= 7
                  ? `Q2 · Back-and-forth touchdowns! Both offenses trade blows (+7 each).`
                  : usQ2 >= 7
                    ? `Q2 · ${state.playerName} sparks a crisp ${usAbbr} touchdown drive (+7)!`
                    : oppQ2 >= 7
                      ? `Q2 · ${po.opponent.abbr} answers with a physical touchdown drive (+7).`
                      : `Q2 · Defenses trade stops approaching the 2-minute warning.`,
            },
          ]
        : buildQuarterBeats(2, usQ2, oppQ2, state.playerName, state.pos, usAbbr, po.opponent.abbr)
    return {
      ...state,
      activePlayoff: {
        ...po,
        beats: [...po.beats, ...q2Beats],
        beatIdx: po.beats.length + 1,
        quarterBuilt: 2,
      },
    }
  }

  if (nextQ === 3) {
    const usQ3 = scriptQuarterPts(po.scriptBias)
    const oppQ3 = scriptQuarterPts(-po.scriptBias)
    const q3Beats = buildQuarterBeats(3, usQ3, oppQ3, state.playerName, state.pos, usAbbr, po.opponent.abbr)
    return {
      ...state,
      activePlayoff: {
        ...po,
        beats: [...po.beats, ...q3Beats],
        beatIdx: po.beats.length + 1,
        quarterBuilt: 3,
      },
    }
  }

  if (nextQ === 4) {
    const usQ4 = scriptQuarterPts(po.scriptBias)
    const oppQ4 = scriptQuarterPts(-po.scriptBias)
    const q4Beats = buildQuarterBeats(4, usQ4, oppQ4, state.playerName, state.pos, usAbbr, po.opponent.abbr)
    const withQ4: ActivePlayoffGame = {
      ...po,
      beats: [...po.beats, ...q4Beats],
      beatIdx: po.beats.length + 1,
      quarterBuilt: 4,
    }
    return finalizePlayoffRecord(state, withQ4)
  }

  return {
    ...state,
    activePlayoff: { ...po, finished: true },
  }
}

/** Fast-forwards the current live playoff game straight to its next choice or FINAL score. */
export function skipCurrentPlayoffGame(state: SingleSeasonState): SingleSeasonState {
  let cur = state
  let guard = 0
  while (
    cur.phase === 'playoff_live' &&
    cur.activePlayoff &&
    !cur.activePlayoff.awaitingCall &&
    !cur.activePlayoff.finished &&
    guard < 50
  ) {
    cur = tickPlayoffQuarter(cur)
    guard++
  }
  return cur
}

/** Applies any in-game playoff choice (Q1, Q2, Q3, or Q4) and immediately ticks the result onto the live scoreboard! */
export function applyPlayoffQ4Choice(state: SingleSeasonState, choiceId: string): SingleSeasonState {
  const po = state.activePlayoff
  if (!po || !po.awaitingCall) return state

  const call = po.awaitingCall
  const usAbbr = state.team?.abbr ?? 'US'

  // Early-game (Q1 or Q2) choice: adds points/momentum right inside that quarter and closes the quarter!
  if (call.kind === 'early') {
    const q = call.quarter
    const qTag = `Q${q}`
    let usPts = 0
    let oppPts = 0
    let biasShift = 0
    let note = ''
    const odds = earlyPlayoffOdds(state, choiceId).pct / 100

    if (choiceId === 'go_big') {
      if (Math.random() < odds) {
        usPts = 7
        biasShift = 0.06
        note = `${qTag} ${call.clock} · BOOM! ${state.playerName} converts the bold call for a huge TD (+7)!`
      } else {
        oppPts = Math.random() < 0.55 ? 3 : 0
        biasShift = -0.04
        note = `${qTag} ${call.clock} · Stopped on 4th down! ${po.opponent.abbr} flips field position${oppPts ? ' for a FG (+3)' : ''}.`
      }
    } else if (choiceId === 'safe_fg') {
      if (Math.random() < odds) {
        usPts = 3
        note = `${qTag} ${call.clock} · Smart football — ${usAbbr} drills the field goal (+3).`
      } else {
        note = `${qTag} ${call.clock} · Kick drifts wide right — no points on the drive.`
      }
    } else {
      if (Math.random() < odds) {
        usPts = Math.random() < 0.6 ? 7 : 3
        biasShift = 0.09
        note = `${qTag} ${call.clock} · Hurry-up tempo gases ${po.opponent.abbr}! ${usAbbr} adds +${usPts} and steals momentum.`
      } else {
        biasShift = -0.03
        note = `${qTag} ${call.clock} · ${po.opponent.abbr} calls timeout and stalls the hurry-up drive.`
      }
    }

    const endBeat: PlayoffBeat = {
      quarter: q,
      clock: '0:00',
      usDelta: 0,
      oppDelta: 0,
      note: q === 2 ? 'HALFTIME · Teams head to the locker room.' : `End of Q${q}.`,
    }

    const newBeats = [
      ...po.beats,
      { quarter: q, clock: call.clock, usDelta: usPts, oppDelta: oppPts, note },
      endBeat,
    ]

    return {
      ...state,
      activePlayoff: {
        ...po,
        beats: newBeats,
        beatIdx: po.beats.length + 1,
        earlyCallDone: true,
        scriptBias: clamp(po.scriptBias + biasShift, -0.32, 0.32),
        awaitingCall: null,
      },
    }
  }

  // Late-game (Q3 or Q4) choice!
  const usNow = po.beats.reduce((s, b) => s + b.usDelta, 0)
  const oppNow = po.beats.reduce((s, b) => s + b.oppDelta, 0)
  const margin = usNow - oppNow
  const chance = latePlayoffOdds(state, choiceId, margin).pct / 100

  const wonCall = Math.random() < chance
  const q = call.quarter

  if (q === 3) {
    // Q3 Momentum Swing: adds big Q3 points & shifts bias heading into Q4!
    const usPts = wonCall ? (choiceId === 'takeover' ? 7 : 7) : 0
    const oppPts = wonCall ? 0 : (Math.random() < 0.6 ? 7 : 3)
    const swingNote = wonCall
      ? `Q3 ${call.clock} · MASSIVE SWING! ${state.playerName} delivers a clutch 3rd-quarter touchdown (+7)!`
      : `Q3 ${call.clock} · ${po.opponent.abbr} shuts down the drive and counters (+${oppPts})!`

    return {
      ...state,
      activePlayoff: {
        ...po,
        beats: [...po.beats, { quarter: 3, clock: call.clock, usDelta: usPts, oppDelta: oppPts, note: swingNote }],
        beatIdx: po.beats.length + 1,
        lateCallDone: true,
        scriptBias: clamp(po.scriptBias + (wonCall ? 0.1 : -0.09), -0.32, 0.32),
        awaitingCall: null,
      },
    }
  }

  // Q4 Game-Deciding Call: builds Q4 around the play outcome and lets Q4 clock tick down!
  let usQ4 = scriptQuarterPts(po.scriptBias)
  let oppQ4 = scriptQuarterPts(-po.scriptBias)
  if (wonCall) {
    const needed = oppNow + oppQ4 - usNow + (Math.random() < 0.65 ? 3 : 7)
    usQ4 = Math.max(3, needed <= 3 ? 3 : needed <= 7 ? 7 : needed <= 10 ? 10 : needed <= 14 ? 14 : Math.min(24, needed))
    if (usNow + usQ4 <= oppNow + oppQ4) usQ4 = oppNow + oppQ4 - usNow + 3
  } else {
    const oppNeeded = usNow + usQ4 - oppNow + 3
    oppQ4 = Math.max(3, oppNeeded <= 3 ? 3 : oppNeeded <= 7 ? 7 : oppNeeded <= 10 ? 10 : Math.min(21, oppNeeded))
    if (oppNow + oppQ4 <= usNow + usQ4) oppQ4 = usNow + usQ4 - oppNow + 3
  }

  const q4Highlight = wonCall
    ? (margin <= -15
      ? `ALL-TIME MIRACLE! ${state.playerName} sparks an unbelievable 4th-quarter comeback over ${po.opponent.abbr}!`
      : choiceId === 'takeover'
        ? `SUPERSTAR TAKEOVER! ${state.playerName} delivers the clutch 4th-quarter dagger vs ${po.opponent.abbr}!`
        : choiceId === 'clinical'
          ? `ICE IN THE VEINS! ${state.playerName} leads a surgical 2-minute drive to beat ${po.opponent.abbr}!`
          : `${state.playerName} draws double coverage and ${usAbbr} punches in the game-winner!`)
    : `${po.opponent.abbr} comes up with a huge late stop to lock down the 4th quarter.`

  const q4Beats = buildQuarterBeats(4, usQ4, oppQ4, state.playerName, state.pos, usAbbr, po.opponent.abbr, q4Highlight)
  const withQ4: ActivePlayoffGame = {
    ...po,
    beats: [...po.beats, ...q4Beats],
    beatIdx: po.beats.length + 1,
    quarterBuilt: 4,
    lateCallDone: true,
    awaitingCall: null,
  }
  return finalizePlayoffRecord(state, withQ4)
}

/** Advances from a finished playoff scoreboard to the next playoff round (or final season results). */
export function advancePlayoffRound(state: SingleSeasonState): SingleSeasonState {
  const po = state.activePlayoff
  if (!po || !po.finished) return state

  if (!po.won || po.stage === 'SB') {
    const isCfb = state.league === 'cfb'
    return {
      ...state,
      phase: 'complete',
      activePlayoff: null,
      lastFlash: po.won
        ? {
            tone: 'gold',
            title: isCfb ? '🏆 NATIONAL CHAMPIONS!' : '🏆 SUPER BOWL CHAMPIONS!',
            body: isCfb
              ? `${state.playerName} led ${state.team?.name ?? 'the squad'} all the way to the CFP National Championship!`
              : `${state.playerName} led the ${state.team?.name ?? 'squad'} all the way to the Lombardi Trophy!`,
          }
        : {
            tone: 'warn',
            title: `${state.playoffFinish} vs ${po.opponent.name}`,
            body: isCfb
              ? 'Your playoff run ends in January — see where your year ranks among the Greatest CFB Seasons!'
              : 'Your season ends in January — see where your year ranks among the Greatest NFL Seasons!',
          },
    }
  }

  const nextStage: 'DIV' | 'CONF' | 'SB' =
    po.stage === 'WC' ? 'DIV' : po.stage === 'DIV' ? 'CONF' : 'SB'
  return startPlayoffGame(state, nextStage)
}

/** Advances ONE single week during the regular season ticker — pauses cleanly at every decision & playoffs! */
export function tickOneGame(state: SingleSeasonState): SingleSeasonState {
  if (state.phase === 'sim_1_5') {
    const wk = state.games.length + 1
    const opp = state.schedule[wk - 1] ?? state.week12Opp
    const next = appendGame(state, makeOneGame(state, wk, `Wk ${wk}`, 'regular', opp))
    if (wk >= 5) {
      return { ...next, phase: 'week6_adjust', pendingDecision: buildWeek6Decision(next) }
    }
    return next
  }

  if (state.phase === 'sim_6_11') {
    const wk = state.games.length + 1
    const opp = state.schedule[wk - 1] ?? state.week12Opp
    const next = appendGame(state, makeOneGame(state, wk, `Wk ${wk}`, 'regular', opp))
    if (wk >= 11) {
      return { ...next, phase: 'week12_primetime', pendingDecision: buildWeek12Decision(next) }
    }
    return next
  }

  if (state.phase === 'sim_13_17') {
    const wk = state.games.length + 1
    const opp = state.schedule[wk - 1] ?? state.week12Opp
    const next = appendGame(state, makeOneGame(state, wk, `Wk ${wk}`, 'regular', opp))
    if (wk >= 17) {
      const madePlayoffs = next.regWins >= 10 || (next.regWins === 9 && Math.random() < 0.48)
      const seed = madePlayoffs
        ? next.regWins >= 14 ? 1 : next.regWins >= 13 ? 2 : next.regWins >= 12 ? 3 : next.regWins >= 11 ? 4 : next.regWins === 10 ? randInt(5, 6) : 7
        : null
      if (!madePlayoffs) {
        return {
          ...next,
          madePlayoffs: false,
          seed: null,
          playoffFinish: 'Missed Playoffs',
          phase: 'complete',
          pendingDecision: null,
          lastFlash: {
            tone: 'warn',
            title: `Season Complete (${next.regWins}–${next.regLosses}) — Missed Playoffs`,
            body: 'Your 17-game regular season is in the books. Check your Best Season ranking below!',
          },
        }
      }
      const ready: SingleSeasonState = {
        ...next,
        madePlayoffs: true,
        seed,
        playoffFinish: 'In Playoffs',
      }
      return startPlayoffGame(ready, seed === 1 ? 'DIV' : 'WC')
    }
    return next
  }

  return state
}

/** Applies the user's in-season choice and resumes ticking toward the next milestone. */
export function applySeasonChoice(state: SingleSeasonState, choiceId: string): SingleSeasonState {
  if (!state.pendingDecision) return state
  const id = state.pendingDecision.id

  if (id === 'pick_team') {
    const idx = choiceId === 'contender' ? 0 : choiceId === 'volume' ? 1 : 2
    const chosen = state.teamOffers[idx]
    const teamSupport = idx === 0 ? 86 : idx === 1 ? 81 : 78
    const usageMod = idx === 1 ? 11 : idx === 2 ? 7 : 0
    const clutchMod = idx === 2 ? 5 : 0
    // Seed 4 strictly unique playoff opponents
    const [wcOpp, divOpp, confOpp, sbOpp] = buildPlayoffBracketOpps(
      chosen,
      [...state.schedule, ...state.teamOffers],
      state.league,
    )
    const nextSchedule = [...state.schedule]
    nextSchedule[17] = wcOpp
    nextSchedule[18] = divOpp
    nextSchedule[19] = confOpp
    nextSchedule[20] = sbOpp

    return {
      ...state,
      team: chosen,
      teamSupport,
      usageMod,
      clutchMod,
      schedule: nextSchedule,
      playoffOpp: confOpp,
      phase: 'sim_1_5',
      pendingDecision: null,
      lastFlash: {
        tone: 'good',
        title: `Signed With the ${chosen.name}!`,
        body: 'Kickoff! Simulating Weeks 1–5…',
      },
    }
  }

  if (id === 'week6_adjust') {
    if (choiceId === 'attack') {
      return {
        ...state,
        usageMod: state.usageMod + 10,
        phase: 'sim_6_11',
        pendingDecision: null,
        lastFlash: { tone: 'good', title: 'Big-Play Mode Activated (+10% Stat Volume)', body: 'Attacking defenses across Weeks 6–11…' },
      }
    }
    if (choiceId === 'team_first') {
      return {
        ...state,
        teamSupport: clamp(state.teamSupport + 4, 74, 92),
        phase: 'sim_6_11',
        pendingDecision: null,
        lastFlash: { tone: 'good', title: 'Locked-In Execution (+4 Team Win Edge)', body: 'Grinding out wins across Weeks 6–11…' },
      }
    }
    const nextScores = [...state.scores]
    const wIdx = nextScores.reduce((w, v, i) => (v < nextScores[w] ? i : w), 0)
    nextScores[wIdx] = Math.min(99, nextScores[wIdx] + 6)
    return {
      ...state,
      scores: nextScores,
      ovr: avg(nextScores),
      phase: 'sim_6_11',
      pendingDecision: null,
      lastFlash: {
        tone: 'good',
        title: `Upgraded ${state.traits[wIdx]?.label ?? 'Trait'} (+6 → ${nextScores[wIdx]})!`,
        body: 'Heading into Weeks 6–11 with a more complete game…',
      },
    }
  }

  if (id === 'week12_primetime') {
    const opp = state.week12Opp
    const chance = week12PlayOdds(state, choiceId).pct / 100
    const won = Math.random() < chance
    const wk12Game = makeOneGame(state, 12, 'Wk 12', 'regular', opp, won, won ? 1.24 : 0.92)
    const next = appendGame(state, wk12Game)
    return {
      ...next,
      clutchMod: next.clutchMod + (won ? 4 : 0),
      phase: 'sim_13_17',
      pendingDecision: null,
      lastFlash: won
        ? {
            tone: 'gold',
            title: `PRIMETIME DAGGER! Beat ${opp.abbr} ${wk12Game.usScore}–${wk12Game.oppScore}`,
            body: `Monster Week 12 (${wk12Game.playerLine}) — surging into the stretch run (Weeks 13–17)!`,
          }
        : {
            tone: 'warn',
            title: `${state.league === 'cfb' ? 'Primetime' : 'SNF'} Thriller Falls Short vs ${opp.abbr} (${wk12Game.usScore}–${wk12Game.oppScore})`,
            body: 'Tough primetime loss — regrouping for the final 5 weeks (Weeks 13–17)…',
          },
    }
  }

  return state
}

/** Computes live 6-box regular-season stats for display at any week (1..17). */
export function getSeasonStatBoxes(state: SingleSeasonState): SeasonStatBox[] {
  const regCount = Math.max(1, state.games.filter((g) => g.stage === 'regular').length)
  if (state.pos === 'QB') {
    const compPct = state.t5 / regCount
    const rtg = clamp(76 + state.t2 * 0.92 + (state.t1 / regCount - 190) * 0.14 - state.t3 * 1.15, 68, 124.5)
    return [
      { label: 'Pass YDS', value: state.t1.toLocaleString(), accent: true },
      { label: 'Pass TD', value: String(state.t2), accent: true },
      { label: 'INT', value: String(state.t3) },
      { label: 'Rush YDS', value: state.t4.toLocaleString() },
      { label: 'Comp %', value: `${compPct.toFixed(1)}%` },
      { label: 'Passer RTG', value: rtg.toFixed(1) },
    ]
  }
  if (state.pos === 'WR') {
    const ypr = state.t1 > 0 ? state.t2 / state.t1 : 0
    return [
      { label: 'Receptions', value: String(state.t1) },
      { label: 'Rec YDS', value: state.t2.toLocaleString(), accent: true },
      { label: 'Rec TD', value: String(state.t3), accent: true },
      { label: 'Yds / Rec', value: ypr.toFixed(1) },
      { label: 'YAC YDS', value: state.t4.toLocaleString() },
      { label: '20+ Plays', value: String(state.t5) },
    ]
  }
  if (state.pos === 'RB') {
    const ypc = state.t5 > 0 ? state.t1 / state.t5 : 0
    const scrim = state.t1 + state.t3
    return [
      { label: 'Rush YDS', value: state.t1.toLocaleString(), accent: true },
      { label: 'Rush TD', value: String(state.t2), accent: true },
      { label: 'Yds / Carry', value: ypc.toFixed(1) },
      { label: 'Rec YDS', value: state.t3.toLocaleString() },
      { label: 'Rec TD', value: String(state.t4) },
      { label: 'Scrimmage', value: scrim.toLocaleString() },
    ]
  }
  return [
    { label: 'Tackles', value: String(state.t1) },
    { label: 'Sacks', value: String(Math.round(state.t2 * 10) / 10), accent: true },
    { label: 'INTs', value: String(state.t3), accent: true },
    { label: 'Forced Fum', value: String(state.t4) },
    { label: 'TFLs', value: String(state.t5) },
    { label: 'Record', value: `${state.regWins}–${state.regLosses}` },
  ]
}

/** Computes realistic THIS-SEASON NFL Rank (#1..#32), All-Time Single-Season Rank, and accurate NFL Accomplishments. */
export function evaluateBestSeason(state: SingleSeasonState): {
  ranking: BestSeasonRanking
  awards: SeasonAward[]
  biggestStrength: BuildTraitBreakdown
  weakestLink: BuildTraitBreakdown
} {
  let statScore = 60
  let myLine = ''

  if (state.pos === 'QB') {
    statScore = (state.t1 / 5500) * 42 + (state.t2 / 52) * 31 + (state.t4 / 1050) * 9 - state.t3 * 0.55
    myLine = `${state.t1.toLocaleString()} YDS · ${state.t2} TD · ${state.t3} INT`
  } else if (state.pos === 'WR') {
    statScore = (state.t2 / 2150) * 45 + (state.t3 / 20) * 25 + (state.t1 / 150) * 9
    myLine = `${state.t1} REC · ${state.t2.toLocaleString()} YDS · ${state.t3} TD`
  } else if (state.pos === 'RB') {
    const scrim = state.t1 + state.t3
    const tds = state.t2 + state.t4
    statScore = (scrim / 2500) * 45 + (tds / 28) * 28
    myLine = `${state.t1.toLocaleString()} RUSH · ${tds} TOT TD`
  } else {
    statScore = (state.t2 / 21.5) * 41 + (state.t3 / 8) * 24 + (state.t1 / 140) * 18 + state.t4 * 1.5
    myLine = `${state.t1} TKL · ${Math.round(state.t2 * 10) / 10} SCK · ${state.t3} INT`
  }

  // Regular-season dominance score (used for THIS SEASON's NFL rank & regular-season awards!)
  const regBonus = Math.max(0, state.regWins - 7) * 1.2
  const regScore = clamp(Math.round(statScore + regBonus + 4), 42, 99)

  // Total season score (includes playoffs/Super Bowl for All-Time Single-Season Rankings)
  const playoffBonus = state.wonSuperBowl ? 8 : state.playoffWins * 2.2
  const score = clamp(Math.round(regScore + playoffBonus), 45, 102)

  // Realistic THIS-SEASON NFL Position Rank (#1..#32 starters this year!)
  const nflSeasonRank =
    regScore >= 84 ? 1
      : regScore >= 79 ? 2
        : regScore >= 75 ? 3
          : regScore >= 71 ? 4
            : regScore >= 67 ? randInt(5, 6)
              : regScore >= 62 ? randInt(7, 10)
                : regScore >= 56 ? randInt(11, 16)
                  : clamp(Math.round(32 - (regScore - 42) * 1.1), 17, 30)

  // All-Time Single-Season Ranking against the 10 Greatest Seasons in History
  const isCfb = state.league === 'cfb'
  const historic = (isCfb ? CFB_HISTORIC_SEASONS : HISTORIC_BEST_SEASONS)[state.pos]
  const minHistoric = historic[historic.length - 1]?.score ?? 74
  const inAllTimeTop = score >= minHistoric

  const userEntry: BestSeasonEntry = {
    name: state.playerName,
    yearTeam: `THIS YR · ${state.team?.abbr ?? (isCfb ? 'CFB' : 'NFL')}`,
    statLine: `${myLine}${state.wonSuperBowl ? (isCfb ? ' · 🏆 Natty' : ' · 🏆 SB') : ''}`,
    score,
    isUser: true,
  }

  let ladder: (BestSeasonEntry & { rank: number })[]
  let allTimeRank: number
  let above: BestSeasonEntry | null
  let passed: BestSeasonEntry | null

  if (inAllTimeTop) {
    const fullList = [...historic, userEntry].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.isUser ? -1 : 1
    })
    const idx = fullList.findIndex((x) => x.isUser)
    allTimeRank = idx + 1
    ladder = fullList.map((entry, i) => ({ ...entry, rank: i + 1 }))
    above = idx > 0 ? fullList[idx - 1] : null
    passed = idx + 1 < fullList.length ? fullList[idx + 1] : null
  } else {
    // Estimate honest historical rank outside Top 10 (e.g. #12..#45) instead of always saying dead-last #11
    allTimeRank = clamp(11 + Math.round((minHistoric - score) * 1.3), 12, 48)
    ladder = historic.map((entry, i) => ({ ...entry, rank: i + 1 }))
    above = historic[historic.length - 1] ?? null
    passed = null
  }

  const tierLabel =
    allTimeRank === 1 ? `GOAT SINGLE SEASON · #1 ALL-TIME ${state.pos}`
      : allTimeRank <= 5 ? `ALL-TIME TOP-5 ${state.pos} SEASON`
        : inAllTimeTop ? `ALL-TIME TOP-10 ${state.pos} SEASON`
          : nflSeasonRank <= 2 ? (isCfb ? `HEISMAN-CALIBER ${state.pos} SEASON` : `MVP-CALIBER ${state.pos} SEASON`)
            : nflSeasonRank <= 5 ? (isCfb ? `ALL-AMERICAN ${state.pos} SEASON` : `ALL-PRO ${state.pos} SEASON`)
              : nflSeasonRank <= 10 ? (isCfb ? `ALL-CONFERENCE ${state.pos} SEASON` : `PRO BOWL ${state.pos} SEASON`)
                : isCfb ? `SOLID FBS STARTER SEASON` : `SOLID NFL STARTER SEASON`

  // Accurate Accomplishments (Championships + League Honors + Stat Milestones)
  const awards: SeasonAward[] = []

  // 1. Team & Playoff Accomplishments
  if (state.wonSuperBowl) {
    awards.push({ label: isCfb ? '🏆 National Champion' : '🏆 Super Bowl Champion', category: 'champ', tier: 'gold' })
    awards.push({ label: isCfb ? 'CFP Title Game MVP' : 'Super Bowl MVP', category: 'champ', tier: 'gold' })
  } else if (state.playoffFinish === 'Lost Super Bowl' || state.playoffFinish === 'Lost National Championship') {
    awards.push({ label: isCfb ? 'CFP Finalist' : 'Conference Champion', category: 'champ', tier: 'gold' })
  }
  if (state.seed === 1) {
    awards.push({ label: isCfb ? '#1 CFP Seed' : '#1 Playoff Seed', category: 'champ', tier: 'em' })
  }

  // 2. League Annual Honors (driven by THIS SEASON's rank!)
  const wonMvp =
    (state.pos === 'QB' && nflSeasonRank === 1 && state.regWins >= 11) ||
    (state.pos !== 'QB' && nflSeasonRank === 1 && regScore >= 86 && state.regWins >= 11)
  if (wonMvp) {
    awards.push({ label: isCfb ? 'Heisman Trophy' : 'NFL MVP', category: 'honor', tier: 'gold' })
  }
  if (
    (state.pos === 'DEF' && nflSeasonRank <= 2) ||
    (state.pos !== 'DEF' && !wonMvp && nflSeasonRank <= 2) ||
    (state.pos !== 'DEF' && wonMvp && regScore >= 88)
  ) {
    const cfbAward =
      state.pos === 'DEF' ? 'Nagurski / Bednarik Award'
        : state.pos === 'WR' ? 'Biletnikoff Award'
          : state.pos === 'RB' ? 'Doak Walker Award'
            : 'Davey O’Brien Award'
    awards.push({
      label: isCfb ? cfbAward : state.pos === 'DEF' ? 'Defensive Player of the Year' : 'Offensive Player of the Year',
      category: 'honor',
      tier: 'em',
    })
  }
  if (nflSeasonRank <= 2) {
    awards.push({ label: isCfb ? '1st-Team All-American' : '1st-Team All-Pro', category: 'honor', tier: 'blue' })
    awards.push({ label: isCfb ? '1st-Team All-Conf' : 'Pro Bowl', category: 'honor', tier: 'blue' })
  } else if (nflSeasonRank <= 4) {
    awards.push({ label: isCfb ? '2nd-Team All-American' : '2nd-Team All-Pro', category: 'honor', tier: 'blue' })
    awards.push({ label: isCfb ? '1st-Team All-Conf' : 'Pro Bowl', category: 'honor', tier: 'blue' })
  } else if (nflSeasonRank <= 8) {
    awards.push({ label: isCfb ? 'All-Conference' : 'Pro Bowl', category: 'honor', tier: 'blue' })
  }

  // 3. Position Stat Milestones & League Crowns (earned strictly from your real stats!)
  if (state.pos === 'QB') {
    if (state.t1 >= 5000) awards.push({ label: '5,000-Yard Club', category: 'milestone', tier: 'purple' })
    else if (state.t1 >= 4450) awards.push({ label: isCfb ? 'CFB Passing Leader' : 'NFL Passing Leader', category: 'milestone', tier: 'purple' })
    if (state.t2 >= 40) awards.push({ label: '40+ TD Season', category: 'milestone', tier: 'purple' })
    if (state.t4 >= 500) awards.push({ label: '500+ Rush Yds QB', category: 'milestone', tier: 'purple' })
  } else if (state.pos === 'WR') {
    if (state.t1 >= 110 && state.t2 >= 1550 && state.t3 >= 13) {
      awards.push({ label: 'Receiving Triple Crown', category: 'milestone', tier: 'gold' })
    } else if (state.t2 >= 1500) {
      awards.push({ label: '1,500-Yard Club', category: 'milestone', tier: 'purple' })
    }
    if (state.t1 >= 100) awards.push({ label: '100-Catch Season', category: 'milestone', tier: 'purple' })
    if (state.t3 >= 14) awards.push({ label: '14+ Receiving TDs', category: 'milestone', tier: 'purple' })
  } else if (state.pos === 'RB') {
    if (state.t1 >= 2000) awards.push({ label: '2,000-Yard Club', category: 'milestone', tier: 'gold' })
    else if (state.t1 >= 1450) awards.push({ label: isCfb ? 'CFB Rushing Leader' : 'NFL Rushing Title', category: 'milestone', tier: 'purple' })
    if (state.t1 >= 1000 && state.t3 >= 500) awards.push({ label: '1,000 / 500 Dual-Threat', category: 'milestone', tier: 'purple' })
    if (state.t2 + state.t4 >= 16) awards.push({ label: '16+ Total TDs', category: 'milestone', tier: 'purple' })
  } else {
    if (state.t2 >= 20) awards.push({ label: '20-Sack Club', category: 'milestone', tier: 'gold' })
    else if (state.t2 >= 14.5) awards.push({ label: isCfb ? 'CFB Sack Leader' : 'NFL Sack Leader', category: 'milestone', tier: 'purple' })
    if (state.t3 >= 6) awards.push({ label: 'Ball-Hawk (6+ INTs)', category: 'milestone', tier: 'purple' })
    if (state.t1 >= 100) awards.push({ label: '100+ Tackle Anchor', category: 'milestone', tier: 'purple' })
  }

  let bestIdx = 0
  let worstIdx = 0
  for (let i = 1; i < state.scores.length; i++) {
    if (state.scores[i] > state.scores[bestIdx]) bestIdx = i
    if (state.scores[i] < state.scores[worstIdx]) worstIdx = i
  }

  const biggestStrength: BuildTraitBreakdown = {
    label: state.traits[bestIdx]?.label ?? 'Top Trait',
    short: state.traits[bestIdx]?.short ?? 'TOP',
    score: state.scores[bestIdx] ?? 90,
    sourcePlayer: state.sourcePlayers[bestIdx] ?? (isCfb ? 'CFB Star' : 'NFL Star'),
    note: 'carried your biggest moments all season long',
  }
  const weakestLink: BuildTraitBreakdown = {
    label: state.traits[worstIdx]?.label ?? 'Weakest Trait',
    short: state.traits[worstIdx]?.short ?? 'LOW',
    score: state.scores[worstIdx] ?? 80,
    sourcePlayer: state.sourcePlayers[worstIdx] ?? (isCfb ? 'CFB Star' : 'NFL Star'),
    note: 'was the one area opposing defenses tried to exploit',
  }

  return {
    ranking: {
      score,
      nflSeasonRank,
      allTimeRank,
      inAllTimeTop,
      tierLabel,
      ladder,
      above,
      passed,
    },
    awards,
    biggestStrength,
    weakestLink,
  }
}
