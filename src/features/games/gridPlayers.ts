import type { Team } from '../../api'
import { createRng, seededShuffle } from './gameData'

export interface GridLegend {
  id: string
  name: string
  pos: string
  /** ESPN team IDs this player has suited up for in NFL regular/postseason games. */
  teams: string[]
  /** Optional ESPN athlete ID when known (for headshot / live career merge). */
  espnId?: string
}

const ABBR_TO_ID: Record<string, string> = {
  ATL: '1', BUF: '2', CHI: '3', CIN: '4', CLE: '5', DAL: '6', DEN: '7', DET: '8',
  GB: '9', TEN: '10', IND: '11', KC: '12', LV: '13', LAR: '14', MIA: '15', MIN: '16',
  NE: '17', NO: '18', NYG: '19', NYJ: '20', PHI: '21', ARI: '22', PIT: '23', LAC: '24',
  SF: '25', SEA: '26', TB: '27', WSH: '28', CAR: '29', JAX: '30', BAL: '33', HOU: '34',
}

type RawEntry = [name: string, pos: string, abbrs: string[]]

/**
 * Verified multi-team NFL stars & all-time legends (franchise relocations mapped to current ESPN team IDs:
 * OAK->LV, STL->LAR, SD->LAC, HOU Oilers->TEN, WAS->WSH).
 * Used for: (1) guaranteeing every 3x3 Team x Team grid is 100% solvable,
 * (2) enabling retired legends in search (ESPN search API only indexes active players),
 * and (3) revealing real answers on game over.
 */
const RAW: RawEntry[] = [
  // Quarterbacks
  ['Tom Brady', 'QB', ['NE', 'TB']],
  ['Peyton Manning', 'QB', ['IND', 'DEN']],
  ['Brett Favre', 'QB', ['ATL', 'GB', 'NYJ', 'MIN']],
  ['Drew Brees', 'QB', ['LAC', 'NO']],
  ['Joe Montana', 'QB', ['SF', 'KC']],
  ['Kurt Warner', 'QB', ['LAR', 'NYG', 'ARI']],
  ['Aaron Rodgers', 'QB', ['GB', 'NYJ', 'PIT']],
  ['Russell Wilson', 'QB', ['SEA', 'DEN', 'PIT', 'NYG']],
  ['Matthew Stafford', 'QB', ['DET', 'LAR']],
  ['Jared Goff', 'QB', ['LAR', 'DET']],
  ['Kirk Cousins', 'QB', ['WSH', 'MIN', 'ATL']],
  ['Baker Mayfield', 'QB', ['CLE', 'CAR', 'LAR', 'TB']],
  ['Sam Darnold', 'QB', ['NYJ', 'CAR', 'SF', 'MIN', 'SEA']],
  ['Geno Smith', 'QB', ['NYJ', 'NYG', 'LAC', 'SEA', 'LV']],
  ['Derek Carr', 'QB', ['LV', 'NO']],
  ['Ryan Fitzpatrick', 'QB', ['LAR', 'CIN', 'BUF', 'TEN', 'HOU', 'NYJ', 'TB', 'MIA', 'WSH']],
  ['Josh McCown', 'QB', ['ARI', 'DET', 'LV', 'CAR', 'CHI', 'TB', 'CLE', 'NYJ', 'PHI']],
  ['Andy Dalton', 'QB', ['CIN', 'DAL', 'CHI', 'NO', 'CAR']],
  ['Joe Flacco', 'QB', ['BAL', 'DEN', 'NYJ', 'CLE', 'IND']],
  ['Tyrod Taylor', 'QB', ['BAL', 'BUF', 'CLE', 'LAC', 'HOU', 'NYG', 'NYJ']],
  ['Jacoby Brissett', 'QB', ['NE', 'IND', 'MIA', 'CLE', 'WSH', 'ARI']],
  ['Marcus Mariota', 'QB', ['TEN', 'LV', 'ATL', 'PHI', 'WSH']],
  ['Jameis Winston', 'QB', ['TB', 'NO', 'CLE', 'NYG']],
  ['Case Keenum', 'QB', ['HOU', 'LAR', 'MIN', 'DEN', 'WSH', 'CLE', 'BUF', 'CHI']],
  ['Nick Foles', 'QB', ['PHI', 'LAR', 'KC', 'JAX', 'CHI', 'IND']],
  ['Carson Wentz', 'QB', ['PHI', 'IND', 'WSH', 'LAR', 'KC']],
  ['Ryan Tannehill', 'QB', ['MIA', 'TEN']],
  ['Philip Rivers', 'QB', ['LAC', 'IND']],
  ['Matt Ryan', 'QB', ['ATL', 'IND']],
  ['Michael Vick', 'QB', ['ATL', 'PHI', 'NYJ', 'PIT']],
  ['Carson Palmer', 'QB', ['CIN', 'LV', 'ARI']],
  ['Donovan McNabb', 'QB', ['PHI', 'WSH', 'MIN']],
  ['Alex Smith', 'QB', ['SF', 'KC', 'WSH']],
  ['Cam Newton', 'QB', ['CAR', 'NE']],
  ['Jimmy Garoppolo', 'QB', ['NE', 'SF', 'LV', 'LAR']],
  ['Justin Fields', 'QB', ['CHI', 'PIT', 'NYJ']],
  ['Daniel Jones', 'QB', ['NYG', 'MIN', 'IND']],
  ['Gardner Minshew', 'QB', ['JAX', 'PHI', 'IND', 'LV', 'KC']],
  ['Joshua Dobbs', 'QB', ['PIT', 'JAX', 'TEN', 'CLE', 'ARI', 'MIN', 'SF', 'NE']],
  ['Teddy Bridgewater', 'QB', ['MIN', 'NO', 'CAR', 'DEN', 'MIA', 'DET']],
  ['Mitchell Trubisky', 'QB', ['CHI', 'BUF', 'PIT']],
  ['Drew Lock', 'QB', ['DEN', 'SEA', 'NYG']],
  ['Deshaun Watson', 'QB', ['HOU', 'CLE']],
  ['Vinny Testaverde', 'QB', ['TB', 'CLE', 'BAL', 'NYJ', 'DAL', 'NE', 'CAR']],
  ['Kerry Collins', 'QB', ['CAR', 'NO', 'NYG', 'LV', 'TEN', 'IND']],
  ['Rich Gannon', 'QB', ['MIN', 'WSH', 'KC', 'LV']],
  ['Brad Johnson', 'QB', ['MIN', 'WSH', 'TB', 'DAL']],
  ['Warren Moon', 'QB', ['TEN', 'MIN', 'SEA', 'KC']],
  ['Drew Bledsoe', 'QB', ['NE', 'BUF', 'DAL']],
  ['Randall Cunningham', 'QB', ['PHI', 'MIN', 'DAL', 'BAL']],

  // Wide Receivers
  ['Randy Moss', 'WR', ['MIN', 'LV', 'NE', 'TEN', 'SF']],
  ['Jerry Rice', 'WR', ['SF', 'LV', 'SEA']],
  ['Terrell Owens', 'WR', ['SF', 'PHI', 'DAL', 'BUF', 'CIN']],
  ['Davante Adams', 'WR', ['GB', 'LV', 'NYJ', 'LAR']],
  ['Stefon Diggs', 'WR', ['MIN', 'BUF', 'HOU', 'NE']],
  ['Tyreek Hill', 'WR', ['KC', 'MIA']],
  ['DeAndre Hopkins', 'WR', ['HOU', 'ARI', 'TEN', 'KC', 'BAL']],
  ['Amari Cooper', 'WR', ['LV', 'DAL', 'CLE', 'BUF']],
  ['A.J. Brown', 'WR', ['TEN', 'PHI']],
  ['Keenan Allen', 'WR', ['LAC', 'CHI']],
  ['Brandin Cooks', 'WR', ['NO', 'NE', 'LAR', 'HOU', 'DAL']],
  ['Robert Woods', 'WR', ['BUF', 'LAR', 'TEN', 'HOU']],
  ['Odell Beckham Jr.', 'WR', ['NYG', 'CLE', 'LAR', 'BAL', 'MIA']],
  ['Julio Jones', 'WR', ['ATL', 'TEN', 'TB', 'PHI']],
  ['DeSean Jackson', 'WR', ['PHI', 'WSH', 'TB', 'LAR', 'LV', 'BAL']],
  ['Brandon Marshall', 'WR', ['DEN', 'MIA', 'CHI', 'NYJ', 'NYG', 'SEA']],
  ['Anquan Boldin', 'WR', ['ARI', 'BAL', 'SF', 'DET']],
  ['Wes Welker', 'WR', ['LAC', 'MIA', 'NE', 'DEN', 'LAR']],
  ['Steve Smith Sr.', 'WR', ['CAR', 'BAL']],
  ['Emmanuel Sanders', 'WR', ['PIT', 'DEN', 'SF', 'NO', 'BUF']],
  ['Golden Tate', 'WR', ['SEA', 'DET', 'PHI', 'NYG']],
  ['Adam Thielen', 'WR', ['MIN', 'CAR']],
  ['Allen Robinson', 'WR', ['JAX', 'CHI', 'LAR', 'PIT', 'DET']],
  ['Jarvis Landry', 'WR', ['MIA', 'CLE', 'NO']],
  ['Calvin Ridley', 'WR', ['ATL', 'JAX', 'TEN']],
  ['D.J. Moore', 'WR', ['CAR', 'CHI']],
  ['Marquise Brown', 'WR', ['BAL', 'ARI', 'KC']],
  ['Cooper Kupp', 'WR', ['LAR', 'SEA']],
  ['DK Metcalf', 'WR', ['SEA', 'PIT']],
  ['Deebo Samuel', 'WR', ['SF', 'WSH']],
  ['Mike Williams', 'WR', ['LAC', 'NYJ', 'PIT']],
  ['Christian Kirk', 'WR', ['ARI', 'JAX', 'HOU']],
  ['Diontae Johnson', 'WR', ['PIT', 'CAR', 'BAL', 'HOU']],
  ['JuJu Smith-Schuster', 'WR', ['PIT', 'KC', 'NE']],
  ['Sammy Watkins', 'WR', ['BUF', 'LAR', 'KC', 'BAL', 'GB']],
  ['Marvin Jones Jr.', 'WR', ['CIN', 'DET', 'JAX']],
  ['Tyler Boyd', 'WR', ['CIN', 'TEN']],
  ['Jerry Jeudy', 'WR', ['DEN', 'CLE']],
  ['Gabe Davis', 'WR', ['BUF', 'JAX']],
  ['Darnell Mooney', 'WR', ['CHI', 'ATL']],
  ['Nelson Agholor', 'WR', ['PHI', 'LV', 'NE', 'BAL']],
  ['Randall Cobb', 'WR', ['GB', 'DAL', 'HOU', 'NYJ']],
  ['Cole Beasley', 'WR', ['DAL', 'BUF', 'TB']],
  ['Antonio Brown', 'WR', ['PIT', 'NE', 'TB']],
  ['Chad Johnson', 'WR', ['CIN', 'NE']],
  ['Andre Johnson', 'WR', ['HOU', 'IND', 'TEN']],
  ['Torry Holt', 'WR', ['LAR', 'JAX']],
  ['Isaac Bruce', 'WR', ['LAR', 'SF']],
  ['Cris Carter', 'WR', ['PHI', 'MIN', 'MIA']],

  // Running Backs
  ['Christian McCaffrey', 'RB', ['CAR', 'SF']],
  ['Saquon Barkley', 'RB', ['NYG', 'PHI']],
  ['Derrick Henry', 'RB', ['TEN', 'BAL']],
  ['Adrian Peterson', 'RB', ['MIN', 'NO', 'ARI', 'WSH', 'DET', 'TEN', 'SEA']],
  ['Frank Gore', 'RB', ['SF', 'IND', 'MIA', 'BUF', 'NYJ']],
  ['Marshawn Lynch', 'RB', ['BUF', 'SEA', 'LV']],
  ['LeSean McCoy', 'RB', ['PHI', 'BUF', 'KC', 'TB']],
  ["Le'Veon Bell", 'RB', ['PIT', 'NYJ', 'KC', 'BAL', 'TB']],
  ['Ezekiel Elliott', 'RB', ['DAL', 'NE']],
  ['Dalvin Cook', 'RB', ['MIN', 'NYJ', 'BAL', 'DAL']],
  ['Aaron Jones', 'RB', ['GB', 'MIN']],
  ['Josh Jacobs', 'RB', ['LV', 'GB']],
  ['Joe Mixon', 'RB', ['CIN', 'HOU']],
  ['David Montgomery', 'RB', ['CHI', 'DET']],
  ['Tony Pollard', 'RB', ['DAL', 'TEN']],
  ['Raheem Mostert', 'RB', ['MIA', 'SF', 'CLE', 'BAL', 'CHI', 'LV']],
  ['Melvin Gordon', 'RB', ['LAC', 'DEN', 'BAL']],
  ['Mark Ingram II', 'RB', ['NO', 'BAL', 'HOU']],
  ['Latavius Murray', 'RB', ['LV', 'MIN', 'NO', 'BAL', 'DEN', 'BUF']],
  ['Jamaal Williams', 'RB', ['GB', 'DET', 'NO']],
  ['D\'Andre Swift', 'RB', ['DET', 'PHI', 'CHI']],
  ['Austin Ekeler', 'RB', ['LAC', 'WSH']],
  ['Miles Sanders', 'RB', ['PHI', 'CAR', 'DAL']],
  ['Devin Singletary', 'RB', ['BUF', 'HOU', 'NYG']],
  ['Leonard Fournette', 'RB', ['JAX', 'TB', 'BUF']],
  ['Kareem Hunt', 'RB', ['KC', 'CLE']],
  ['James Conner', 'RB', ['PIT', 'ARI']],
  ['Nick Chubb', 'RB', ['CLE', 'HOU']],
  ['Reggie Bush', 'RB', ['NO', 'MIA', 'DET', 'SF', 'BUF']],
  ['LaDainian Tomlinson', 'RB', ['LAC', 'NYJ']],
  ['Ricky Williams', 'RB', ['NO', 'MIA', 'BAL']],
  ['Marshall Faulk', 'RB', ['IND', 'LAR']],
  ['Edgerrin James', 'RB', ['IND', 'ARI', 'SEA']],
  ['Corey Dillon', 'RB', ['CIN', 'NE']],
  ['Emmitt Smith', 'RB', ['DAL', 'ARI']],
  ['Marcus Allen', 'RB', ['LV', 'KC']],
  ['Willis McGahee', 'RB', ['BUF', 'BAL', 'DEN', 'CLE']],
  ['Carlos Hyde', 'RB', ['SF', 'CLE', 'JAX', 'HOU', 'SEA']],

  // Tight Ends
  ['Rob Gronkowski', 'TE', ['NE', 'TB']],
  ['Jimmy Graham', 'TE', ['NO', 'SEA', 'GB', 'CHI']],
  ['Zach Ertz', 'TE', ['PHI', 'ARI', 'WSH']],
  ['Darren Waller', 'TE', ['BAL', 'LV', 'NYG']],
  ['Evan Engram', 'TE', ['NYG', 'JAX', 'DEN']],
  ['Hunter Henry', 'TE', ['LAC', 'NE']],
  ['Austin Hooper', 'TE', ['ATL', 'CLE', 'TEN', 'LV', 'NE']],
  ['Mike Gesicki', 'TE', ['MIA', 'NE', 'CIN']],
  ['Jared Cook', 'TE', ['TEN', 'LAR', 'GB', 'LV', 'NO', 'LAC']],
  ['Jonnu Smith', 'TE', ['TEN', 'NE', 'ATL', 'MIA', 'PIT']],
  ['Dalton Schultz', 'TE', ['DAL', 'HOU']],
  ['Gerald Everett', 'TE', ['LAR', 'SEA', 'LAC', 'CHI']],
  ['Tony Gonzalez', 'TE', ['KC', 'ATL']],
  ['Shannon Sharpe', 'TE', ['DEN', 'BAL']],
  ['Greg Olsen', 'TE', ['CHI', 'CAR', 'SEA']],
  ['Martellus Bennett', 'TE', ['DAL', 'NYG', 'CHI', 'NE', 'GB']],
  ['Delanie Walker', 'TE', ['SF', 'TEN']],
  ['Eric Ebron', 'TE', ['DET', 'IND', 'PIT']],

  // Defense
  ['Khalil Mack', 'LB', ['LV', 'CHI', 'LAC']],
  ['Von Miller', 'LB', ['DEN', 'LAR', 'BUF']],
  ['J.J. Watt', 'DE', ['HOU', 'ARI']],
  ['Ndamukong Suh', 'DT', ['DET', 'MIA', 'LAR', 'TB', 'PHI']],
  ['Calais Campbell', 'DE', ['ARI', 'JAX', 'BAL', 'ATL', 'MIA']],
  ['Jadeveon Clowney', 'DE', ['HOU', 'SEA', 'TEN', 'CLE', 'BAL', 'CAR']],
  ["Za'Darius Smith", 'DE', ['BAL', 'GB', 'MIN', 'CLE', 'DET']],
  ['Yannick Ngakoue', 'DE', ['JAX', 'MIN', 'BAL', 'LV', 'IND', 'CHI', 'NE']],
  ['Haason Reddick', 'LB', ['ARI', 'CAR', 'PHI', 'NYJ', 'TB']],
  ['Chandler Jones', 'DE', ['NE', 'ARI', 'LV']],
  ['Robert Quinn', 'DE', ['LAR', 'MIA', 'DAL', 'CHI', 'PHI']],
  ['Leonard Williams', 'DT', ['NYJ', 'NYG', 'SEA']],
  ['Bobby Wagner', 'LB', ['SEA', 'LAR', 'WSH']],
  ['Demario Davis', 'LB', ['NYJ', 'CLE', 'NO']],
  ['Patrick Queen', 'LB', ['BAL', 'PIT']],
  ['Roquan Smith', 'LB', ['CHI', 'BAL']],
  ['Danielle Hunter', 'DE', ['MIN', 'HOU']],
  ['Brian Burns', 'LB', ['CAR', 'NYG']],
  ['Joey Bosa', 'DE', ['LAC', 'BUF']],
  ['DeForest Buckner', 'DT', ['SF', 'IND']],
  ['Arik Armstead', 'DT', ['SF', 'JAX']],
  ['Chase Young', 'DE', ['WSH', 'SF', 'NO']],
  ['Montez Sweat', 'DE', ['WSH', 'CHI']],
  ['Frank Clark', 'DE', ['SEA', 'KC', 'DEN']],
  ['Jason Pierre-Paul', 'DE', ['NYG', 'TB', 'BAL', 'NO', 'MIA']],
  ['Carlos Dunlap', 'DE', ['CIN', 'SEA', 'KC']],
  ['Deion Sanders', 'CB', ['ATL', 'SF', 'DAL', 'WSH', 'BAL']],
  ['Darrelle Revis', 'CB', ['NYJ', 'TB', 'NE', 'KC']],
  ['Richard Sherman', 'CB', ['SEA', 'SF', 'TB']],
  ['Charles Woodson', 'DB', ['LV', 'GB']],
  ['Patrick Peterson', 'CB', ['ARI', 'MIN', 'PIT']],
  ['Stephon Gilmore', 'CB', ['BUF', 'NE', 'CAR', 'IND', 'DAL', 'MIN']],
  ['Jalen Ramsey', 'CB', ['JAX', 'LAR', 'MIA', 'PIT']],
  ['Darius Slay', 'CB', ['DET', 'PHI', 'PIT']],
  ['Tyrann Mathieu', 'S', ['ARI', 'HOU', 'KC', 'NO']],
  ['Jamal Adams', 'S', ['NYJ', 'SEA', 'TEN', 'DET']],
  ['Minkah Fitzpatrick', 'S', ['MIA', 'PIT']],
  ['Quandre Diggs', 'S', ['DET', 'SEA', 'TEN']],
  ['Justin Simmons', 'S', ['DEN', 'ATL']],
  ['Marcus Peters', 'CB', ['KC', 'LAR', 'BAL', 'LV']],
  ['Aqib Talib', 'CB', ['TB', 'NE', 'DEN', 'LAR']],
  ['Marshon Lattimore', 'CB', ['NO', 'WSH']],
  ['Xavier McKinney', 'S', ['NYG', 'GB']],
  ['C.J. Gardner-Johnson', 'S', ['NO', 'PHI', 'DET', 'HOU']],
  ['Kevin Byard', 'S', ['TEN', 'PHI', 'CHI']],
  ['Budda Baker', 'S', ['ARI']],
  ['L\'Jarius Sneed', 'CB', ['KC', 'TEN']],
  ['Charvarius Ward', 'CB', ['KC', 'SF', 'IND']],
  ['J.C. Jackson', 'CB', ['NE', 'LAC']],
  ['James Bradberry', 'CB', ['CAR', 'NYG', 'PHI']],
  ['Micah Hyde', 'S', ['GB', 'BUF']],
  ['Jordan Poyer', 'S', ['PHI', 'CLE', 'BUF', 'MIA']],
  ['Earl Thomas', 'S', ['SEA', 'BAL']],
  ['Eric Weddle', 'S', ['LAC', 'BAL', 'LAR']],
  ['Ed Reed', 'S', ['BAL', 'HOU', 'NYJ']],
  ['Julius Peppers', 'DE', ['CAR', 'CHI', 'GB']],
  ['Jared Allen', 'DE', ['KC', 'MIN', 'CHI', 'CAR']],
  ['Dwight Freeney', 'DE', ['IND', 'LAC', 'ARI', 'ATL', 'SEA', 'DET']],
  ['DeMarcus Ware', 'LB', ['DAL', 'DEN']],
  ['James Harrison', 'LB', ['PIT', 'CIN', 'NE']],
  ['Reggie White', 'DE', ['PHI', 'GB', 'CAR']],
  ['Rod Woodson', 'DB', ['PIT', 'SF', 'BAL', 'LV']],
  ['Champ Bailey', 'CB', ['WSH', 'DEN']],
  ['Brian Dawkins', 'S', ['PHI', 'DEN']],
  ['John Lynch', 'S', ['TB', 'DEN']],
  ['Junior Seau', 'LB', ['LAC', 'MIA', 'NE']],
  ['Terrell Suggs', 'LB', ['BAL', 'ARI', 'KC']],
]

export const GRID_LEGENDS: GridLegend[] = RAW
  .filter(([, , abbrs]) => abbrs.length >= 2)
  .map(([name, pos, abbrs]) => ({
    id: `legend:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    pos,
    teams: [...new Set(abbrs.map((a) => ABBR_TO_ID[a]).filter(Boolean))],
  }))

/** Returns all curated legends/stars who played for BOTH teamA and teamB. */
export function legendsForPair(
  teamAId: string,
  teamBId: string,
  legends: readonly GridLegend[] = GRID_LEGENDS,
): GridLegend[] {
  return legends.filter((p) => p.teams.includes(teamAId) && p.teams.includes(teamBId))
}

/**
 * Deterministically picks 3 row teams and 3 column teams (6 distinct franchises/schools)
 * where EVERY one of the 9 intersections has at least 1 known player (and >= 9 unique players total).
 * `difficulty`: 'easy' favors high-connectivity teams with deep overlap; 'hard' favors trickier pairs.
 */
export function buildTeamGrid(
  allTeams: Team[],
  seed: string,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium',
  legends: readonly GridLegend[] = GRID_LEGENDS,
): { rows: Team[]; cols: Team[] } | null {
  if (allTeams.length < 6) return null
  const rng = createRng(seed)

  // Precompute pairwise counts for instant lookup
  const pairCounts = new Map<string, number>()
  const teamDegree = new Map<string, number>()
  for (const p of legends) {
    for (const id of p.teams) teamDegree.set(id, (teamDegree.get(id) ?? 0) + 1)
    for (let i = 0; i < p.teams.length; i++) {
      for (let j = i + 1; j < p.teams.length; j++) {
        const k1 = `${p.teams[i]}:${p.teams[j]}`
        const k2 = `${p.teams[j]}:${p.teams[i]}`
        pairCounts.set(k1, (pairCounts.get(k1) ?? 0) + 1)
        pairCounts.set(k2, (pairCounts.get(k2) ?? 0) + 1)
      }
    }
  }

  const connectedTeams = allTeams.filter((t) => (teamDegree.get(t.id) ?? 0) > 0)
  const sourceTeams = connectedTeams.length >= 6 ? connectedTeams : allTeams

  const minPairCount = difficulty === 'easy' ? 2 : 1
  const hasOverlap = (a: string, b: string, minC: number) => (pairCounts.get(`${a}:${b}`) ?? 0) >= minC

  // Narrow pool slightly on Easy (top 18 most-connected teams) and bias Hard toward lower-degree teams
  const sortedByDegree = [...sourceTeams].sort(
    (a, b) => (teamDegree.get(b.id) ?? 0) - (teamDegree.get(a.id) ?? 0),
  )
  const pool =
    difficulty === 'easy'
      ? sortedByDegree.slice(0, Math.min(18, sortedByDegree.length))
      : difficulty === 'hard'
        ? sortedByDegree.slice(Math.min(6, Math.max(0, sortedByDegree.length - 12)))
        : sortedByDegree

  const checkCandidates = (source: Team[], attempts: number, minC: number) => {
    for (let attempt = 0; attempt < attempts; attempt++) {
      const order = seededShuffle(source, rng)
      const rows = order.slice(0, 3)
      const cols: Team[] = []
      for (let i = 3; i < order.length && cols.length < 3; i++) {
        const cand = order[i]
        if (rows.every((r) => hasOverlap(r.id, cand.id, minC))) {
          cols.push(cand)
        }
      }
      if (cols.length === 3) {
        const used = new Set<string>()
        let ok = true
        for (const r of rows) {
          for (const c of cols) {
            const hit = legends.find((p) => !used.has(p.id) && p.teams.includes(r.id) && p.teams.includes(c.id))
            if (!hit) { ok = false; break }
            used.add(hit.id)
          }
          if (!ok) break
        }
        if (ok) return { rows, cols }
      }
    }
    return null
  }

  const picked =
    checkCandidates(pool, 260, minPairCount) ??
    checkCandidates(sortedByDegree, 260, 1) ??
    checkCandidates(sortedByDegree.slice(0, 14), 300, 1)
  if (picked) return picked

  // Deterministic fallback among top-connected teams
  const byId = new Map(allTeams.map((t) => [t.id, t]))
  const fallbackIds = legends === GRID_LEGENDS
    ? { r: ['17', '25', '23'], c: ['20', '14', '33'] }
    : { r: ['333', '61', '194'], c: ['251', '99', '145'] }
  const fallbackRows = fallbackIds.r.map((id) => byId.get(id)).filter((t): t is Team => Boolean(t))
  const fallbackCols = fallbackIds.c.map((id) => byId.get(id)).filter((t): t is Team => Boolean(t))
  if (fallbackRows.length === 3 && fallbackCols.length === 3) {
    return { rows: fallbackRows, cols: fallbackCols }
  }
  return null
}
