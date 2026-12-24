export interface Team {
  id: string
  abbr: string
  name: string
  logo: string
  color: string
}

export type GameState = 'pre' | 'in' | 'post'

export interface Side {
  team: Team
  score: number | null
  record: string
  linescores: number[]
  homeAway: 'home' | 'away'
  winner: boolean
}

export interface Game {
  id: string
  date: string
  state: GameState
  statusText: string // "Final", "Q3 4:12", "Sun 1:00 PM"
  venue: string
  broadcast: string // joined, for display
  networks: string[] // e.g. ["Prime Video"]
  odds?: { details: string; overUnder?: number }
  situation?: Situation // live games only
  leaders: Leader[] // top performers (shown for finished games)
  home: Side
  away: Side
}

export interface Situation {
  downDistance: string // "2nd & 7 at KC 34"
  possessionTeamId?: string
  redZone: boolean
  down?: number
  distance?: number
  yardsToEndzone?: number
  spotText?: string
}

export interface Leader {
  label: string // "PASS"
  player: string // "B. Purdy"
  line: string // "24/33, 327 YDS, 3 TD"
  teamAbbr: string // "SF"
}

export interface WeekRef {
  seasonType: number
  week: number
  label: string
}

export interface Scoreboard {
  games: Game[]
  current: WeekRef
  weeks: WeekRef[]
}

export interface StandingRow {
  team: Team
  wins: number
  losses: number
  ties: number
  pct: string
  pf: number
  pa: number
  diff: string
  streak: string
  seed: number | null
  clincher: string
  home: string
  road: string
  div: string
  conf: string
}

export interface StandingGroup {
  name: string // "AFC East"
  rows: StandingRow[]
}

export interface Standings {
  conferences: { name: string; divisions: StandingGroup[]; seeds: StandingRow[] }[]
}

export interface PollEntry {
  rank: number
  previous: number | null
  trend: string
  points: number
  firstPlaceVotes: number
  record: string
  team: Team
}

export interface PollRanking {
  id: string
  name: string
  shortName: string
  ranks: PollEntry[]
}

export interface TeamStatLine {
  name: string // ESPN's stable key, e.g. "totalYards"
  label: string
  away: string
  home: string
  awayValue: number | null // numeric form for comparison bars (null if unparseable)
  homeValue: number | null
}

export type PlayerCategory = 'passing' | 'rushing' | 'receiving' | 'defensive'

export interface PlayerRow {
  id: string
  name: string
  jersey: string
  position: string // from the team roster; may be empty
  headshot?: string
  stats: string[]
}

export interface PlayerTable {
  category: PlayerCategory
  title: string
  teamId: string
  teamAbbr: string
  labels: string[]
  rows: PlayerRow[]
}

export interface ScoringPlay {
  id: string
  teamAbbr: string
  teamLogo: string
  type: string
  text: string
  period: number
  clock: string
  away: number
  home: number
}

export interface Play {
  id: string
  driveId: string
  teamId: string
  period: number
  clock: string
  down: string // "1st & 10 at SF 37", may be empty
  text: string
  yards: number
  scoring: boolean
  turnover: boolean
  redZone: boolean
  bigPlay: boolean
  fourthDown: boolean
}

export interface Drive {
  id: string
  teamAbbr: string
  teamLogo: string
  summary: string // "6 plays, 47 yards, 3:12"
  result: string
  plays: Play[]
}

export interface PreviewLeader {
  id: string
  name: string
  jersey: string
  position: string
  headshot?: string
  line: string
}

export interface PreviewLeaderRow {
  category: string
  title: string
  away?: PreviewLeader
  home?: PreviewLeader
}

export interface PreviewInjury {
  id: string
  name: string
  position: string
  headshot?: string
  status: string
  detail: string
}

export interface LastGameItem {
  id: string
  week: number
  atVs: string
  oppAbbr: string
  oppLogo?: string
  score: string
  result: 'W' | 'L' | 'T' | ''
}

export interface GamePreviewData {
  seasonYear: number
  predictor?: { awayPct: number; homePct: number }
  venue?: { name: string; city: string; grass?: boolean; image?: string }
  weather?: { temp: number; gust?: number; precip?: number }
  leaders: PreviewLeaderRow[]
  injuries: { away: PreviewInjury[]; home: PreviewInjury[] }
  lastFive: { away: LastGameItem[]; home: LastGameItem[] }
}

export interface LineupStarter {
  slot: string // e.g. "QB", "WR1", "LT", "LCB"
  label: string // e.g. "Quarterback", "Left Tackle"
  id: string
  name: string
  jersey: string
  position: string
  headshot?: string
  backupName?: string
}

export interface TeamLineup {
  offenseName: string
  defenseName: string
  offense: LineupStarter[]
  defense: LineupStarter[]
  special: LineupStarter[]
}

export interface GameDetail {
  game: Game
  stats: TeamStatLine[]
  scoring: ScoringPlay[]
  players: PlayerTable[]
  drives: Drive[]
  preview?: GamePreviewData
}

export interface TeamProfile {
  team: Team
  location: string
  nickname: string
  record: string // "13-1"
  standingSummary: string // "1st in NFC West"
  venue: string
}

export interface ScheduleItem {
  week: number
  seasonType: number
  game: Game
}

export interface Schedule {
  profile: TeamProfile
  items: ScheduleItem[]
  byeWeek?: number
}

export interface RosterPlayer {
  id: string
  name: string
  jersey: string
  position: string
  headshot?: string
  age?: number
  height: string
  weight: string
  experience?: number
  college: string
}

export interface RosterGroup {
  id: string // offense | defense | specialTeam | injuredReserveOrOut | practiceSquad
  name: string
  players: RosterPlayer[]
}

export interface Roster {
  groups: RosterGroup[]
  coach?: string
}

export interface PlayerProfile {
  id: string
  name: string
  jersey: string
  position: string // "QB"
  positionName: string // "Quarterback"
  headshot?: string
  team?: { id: string; name: string; abbr: string; logo?: string; color: string; altColor?: string }
  height: string
  weight: string
  age?: number
  born: string // "Sep 17, 1995 · Whitehouse, TX" (parts that exist)
  college: string
  experience: string
  draft: string
  status: string
  summaryTitle: string // "2026 regular season stats"
  summary: { label: string; value: string; rank: string }[]
}

export interface StatSeason {
  year: string
  teamId: string
  stats: string[]
}

export interface StatCategory {
  name: string
  title: string
  labels: string[]
  seasons: StatSeason[]
  career: string[]
}

export interface GameLogRow {
  eventId: string
  week: number
  date: string
  atVs: string // "vs" | "@"
  opp: { abbr: string; logo: string }
  result: string // "W" | "L" | "T"
  score: string
  stats: string[]
}

export interface GameLog {
  labels: string[]
  names: string[] // ESPN's stable stat keys, parallel to labels
  groups: { title: string; count: number }[] // column groups, e.g. Passing(11) + Rushing(5)
  games: GameLogRow[]
  totals: string[]
}

export interface NewsItem {
  id: string
  headline: string
  description: string
  published: string
  image?: string
  url: string
  source: string // "ESPN" — lets the UI badge items once other feeds are added
  athleteIds: string[]
  teamIds: string[]
}

export interface InjuryItem {
  teamId: string
  teamName: string
  teamAbbr?: string
  teamLogo?: string
  playerId?: string
  headshot?: string
  name: string
  position: string
  status: string // Out / Doubtful / Questionable ...
  detail: string
  date: string
}

export interface TransactionItem {
  date: string
  text: string
  team: { id: string; abbr: string; logo: string }
  url?: string
}

export interface PlayerHit {
  id: string
  name: string
  position: string
  teamAbbr: string
  headshot?: string
  url: string
}

export interface LeaderEntry {
  id: string
  name: string
  jersey: string
  position: string
  headshot?: string
  displayValue: string
  value: number
  team: Team
}

export interface LeaderCategory {
  name: string
  title: string
  group: 'passing' | 'rushing' | 'receiving' | 'defense'
  leaders: LeaderEntry[]
}
