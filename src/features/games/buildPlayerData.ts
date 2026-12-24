export type BuildPosition = 'QB' | 'RB' | 'WR' | 'DEF'

export interface TraitDef {
  key: string
  label: string
  short: string
  desc: string
}

export interface BuildPositionMeta {
  id: BuildPosition
  title: string
  sub: string
  accent: string
  traits: [TraitDef, TraitDef, TraitDef, TraitDef, TraitDef, TraitDef, TraitDef, TraitDef]
}

export const BUILD_POSITIONS: BuildPositionMeta[] = [
  {
    id: 'QB',
    title: 'Quarterback',
    sub: 'Franchise Signal-Caller',
    accent: '#2ee59d',
    traits: [
      { key: 'arm', label: 'Arm Strength', short: 'ARM', desc: 'Deep-ball velocity & throw power' },
      { key: 'acc', label: 'Accuracy', short: 'ACC', desc: 'Ball placement & tight-window touch' },
      { key: 'mob', label: 'Mobility', short: 'MOB', desc: 'Rushing speed & open-field agility' },
      { key: 'iq', label: 'Football IQ', short: 'IQ', desc: 'Pre-snap reads & coverage diagnosis' },
      { key: 'clt', label: 'Clutch Gene', short: 'CLT', desc: '4th-quarter comebacks & playoff ice' },
      { key: 'imp', label: 'Playmaking', short: 'PLY', desc: 'Off-script magic & extending plays' },
      { key: 'pkt', label: 'Pocket Presence', short: 'PKT', desc: 'Poise under pressure & sack avoidance' },
      { key: 'rel', label: 'Quick Release', short: 'REL', desc: 'Lightning-fast motion & timing' },
    ],
  },
  {
    id: 'WR',
    title: 'Wide Receiver',
    sub: 'WR1 Playmaker',
    accent: '#5ab0ff',
    traits: [
      { key: 'spd', label: 'Speed', short: 'SPD', desc: 'Top-end breakaway burner speed' },
      { key: 'rte', label: 'Route Running', short: 'RTE', desc: 'Crisp cuts & separation craft' },
      { key: 'hnd', label: 'Hands', short: 'HND', desc: 'Sure-handed reliability & catch radius' },
      { key: 'ctd', label: 'Contested Catch', short: '50/50', desc: 'Moss-ing defenders in double coverage' },
      { key: 'yac', label: 'YAC', short: 'YAC', desc: 'Broken tackles & yards after catch' },
      { key: 'clt', label: 'Clutch Gene', short: 'CLT', desc: 'Sideline toe-taps & big-game moments' },
      { key: 'prs', label: 'Release vs Press', short: 'PRS', desc: 'Beating physical jams off the line' },
      { key: 'trk', label: 'Deep Tracking', short: 'TRK', desc: 'Over-the-shoulder ball tracking & control' },
    ],
  },
  {
    id: 'RB',
    title: 'Running Back',
    sub: 'Bell-Cow Backfield Star',
    accent: '#f5c542',
    traits: [
      { key: 'spd', label: 'Speed & Burst', short: 'SPD', desc: 'Home-run acceleration through the hole' },
      { key: 'elu', label: 'Elusiveness', short: 'ELU', desc: 'Ankle-breaking jukes & lateral agility' },
      { key: 'pwr', label: 'Power', short: 'PWR', desc: 'Stiff-arms, trucking & short-yardage force' },
      { key: 'vis', label: 'Vision', short: 'VIS', desc: 'Patience & reading developing lanes' },
      { key: 'rec', label: 'Receiving', short: 'REC', desc: 'Pass-catching weapon out of the backfield' },
      { key: 'dur', label: 'Workhorse', short: 'WRK', desc: 'Longevity, stamina & carrying the load' },
      { key: 'bal', label: 'Contact Balance', short: 'BAL', desc: 'Staying upright through arm tackles' },
      { key: 'blk', label: 'Pass Protection', short: 'BLK', desc: 'Picking up blitzers & stonewalling rushers' },
    ],
  },
  {
    id: 'DEF',
    title: 'Defender',
    sub: 'Game-Wrecking All-Pro',
    accent: '#ff7b54',
    traits: [
      { key: 'rsh', label: 'Pass Rush', short: 'RSH', desc: 'Explosive get-off, bend & sack power' },
      { key: 'spd', label: 'Speed & Range', short: 'SPD', desc: 'Sideline-to-sideline closing speed' },
      { key: 'hit', label: 'Hit Power', short: 'HIT', desc: 'Bone-crushing tackles & forced fumbles' },
      { key: 'cov', label: 'Coverage', short: 'COV', desc: 'Shutdown mirroring & lock-down trail' },
      { key: 'iq', label: 'Football IQ', short: 'IQ', desc: 'Film-study anticipation & play diagnosis' },
      { key: 'clt', label: 'Game-Wrecker', short: 'CLUTCH', desc: 'Takeover plays when the game is on the line' },
      { key: 'tkl', label: 'Sure Tackling', short: 'TKL', desc: 'Open-field wrap-up & zero missed tackles' },
      { key: 'hwk', label: 'Ball Hawk', short: 'HAWK', desc: 'Interceptions, strips & turnover instincts' },
    ],
  },
]

export interface BuildPlayerCandidate {
  id: string
  name: string
  posLabel: string
  teamAbbr: string
  isHistoric: boolean
  /** 8 ratings corresponding in exact order to the position's 8 traits (58..99). */
  stats: [number, number, number, number, number, number, number, number]
}

type RawCand = [
  name: string,
  posLabel: string,
  teamAbbr: string,
  isHistoric: boolean,
  stats: [number, number, number, number, number, number, number, number],
]

// Each pool blends current NFL stars (active) with iconic historic legends so every roll has real strategy!
const RAW_POOLS: Record<BuildPosition, RawCand[]> = {
  // Traits: [Arm Strength, Accuracy, Mobility, Football IQ, Clutch Gene, Playmaking, Pocket Presence, Quick Release]
  QB: [
    ['Patrick Mahomes', 'QB', 'KC', false, [98, 94, 86, 96, 99, 99, 97, 94]],
    ['Josh Allen', 'QB', 'BUF', false, [99, 88, 94, 88, 91, 96, 90, 88]],
    ['Lamar Jackson', 'QB', 'BAL', false, [91, 89, 99, 90, 88, 98, 92, 87]],
    ['Joe Burrow', 'QB', 'CIN', false, [88, 97, 81, 95, 95, 91, 95, 94]],
    ['Jalen Hurts', 'QB', 'PHI', false, [88, 86, 94, 87, 92, 89, 84, 83]],
    ['Justin Herbert', 'QB', 'LAC', false, [98, 91, 84, 88, 84, 89, 88, 92]],
    ['Jayden Daniels', 'QB', 'WSH', false, [88, 90, 96, 87, 92, 94, 89, 90]],
    ['C.J. Stroud', 'QB', 'HOU', false, [90, 93, 80, 90, 88, 87, 89, 93]],
    ['Brock Purdy', 'QB', 'SF', false, [80, 92, 81, 91, 88, 86, 90, 92]],
    ['Matthew Stafford', 'QB', 'LAR', false, [96, 91, 68, 92, 95, 91, 91, 96]],
    ['Jordan Love', 'QB', 'GB', false, [93, 86, 82, 85, 86, 89, 86, 87]],
    ['Jared Goff', 'QB', 'DET', false, [85, 93, 66, 91, 86, 78, 88, 91]],
    ['Dak Prescott', 'QB', 'DAL', false, [88, 90, 79, 89, 82, 84, 88, 88]],
    ['Baker Mayfield', 'QB', 'TB', false, [91, 86, 80, 85, 89, 88, 83, 89]],
    ['Tua Tagovailoa', 'QB', 'MIA', false, [79, 94, 72, 89, 82, 79, 84, 98]],
    ['Kyler Murray', 'QB', 'ARI', false, [89, 84, 95, 81, 82, 93, 80, 91]],
    ['Trevor Lawrence', 'QB', 'JAX', false, [92, 84, 85, 83, 83, 86, 82, 87]],
    ['Bo Nix', 'QB', 'DEN', false, [86, 86, 88, 85, 85, 86, 86, 88]],
    ['Caleb Williams', 'QB', 'CHI', false, [94, 83, 90, 82, 86, 95, 79, 89]],
    ['Sam Darnold', 'QB', 'SEA', false, [90, 84, 80, 82, 81, 84, 80, 85]],
    ['Kirk Cousins', 'QB', 'ATL', false, [84, 91, 64, 89, 79, 74, 83, 88]],
    ['Aaron Rodgers', 'QB', 'GB', true, [97, 98, 82, 98, 95, 97, 96, 99]],
    ['Tom Brady', 'QB', 'NE', true, [91, 97, 62, 99, 99, 82, 99, 98]],
    ['Peyton Manning', 'QB', 'IND', true, [90, 98, 60, 99, 94, 80, 98, 97]],
    ['Drew Brees', 'QB', 'NO', true, [86, 99, 68, 97, 94, 84, 98, 96]],
    ['Joe Montana', 'QB', 'SF', true, [87, 97, 79, 98, 99, 90, 97, 95]],
    ['Dan Marino', 'QB', 'MIA', true, [99, 96, 63, 95, 91, 85, 97, 99]],
    ['Michael Vick', 'QB', 'ATL', true, [97, 77, 99, 79, 85, 97, 79, 86]],
    ['John Elway', 'QB', 'DEN', true, [99, 89, 88, 93, 97, 94, 92, 91]],
    ['Steve Young', 'QB', 'SF', true, [90, 96, 94, 95, 93, 95, 93, 92]],
    ['Brett Favre', 'QB', 'GB', true, [99, 86, 78, 87, 93, 95, 88, 93]],
    ['Cam Newton', 'QB', 'CAR', true, [94, 81, 95, 83, 88, 92, 84, 82]],
  ],

  // Traits: [Speed, Route Running, Hands, Contested Catch, YAC, Clutch Gene, Release vs Press, Deep Tracking]
  WR: [
    ['Justin Jefferson', 'WR', 'MIN', false, [93, 99, 97, 96, 92, 95, 97, 98]],
    ["Ja'Marr Chase", 'WR', 'CIN', false, [96, 93, 94, 93, 98, 95, 93, 96]],
    ['Tyreek Hill', 'WR', 'MIA', false, [99, 91, 89, 83, 97, 91, 92, 95]],
    ['CeeDee Lamb', 'WR', 'DAL', false, [92, 96, 94, 91, 95, 91, 94, 93]],
    ['A.J. Brown', 'WR', 'PHI', false, [91, 90, 92, 96, 97, 93, 96, 93]],
    ['Amon-Ra St. Brown', 'WR', 'DET', false, [88, 97, 98, 91, 91, 94, 94, 91]],
    ['Puka Nacua', 'WR', 'LAR', false, [89, 93, 95, 94, 95, 92, 91, 92]],
    ['Nico Collins', 'WR', 'HOU', false, [93, 90, 92, 95, 92, 90, 93, 94]],
    ['Malik Nabers', 'WR', 'NYG', false, [96, 92, 90, 91, 95, 89, 92, 92]],
    ['Brian Thomas Jr.', 'WR', 'JAX', false, [97, 88, 89, 91, 91, 88, 89, 95]],
    ['Mike Evans', 'WR', 'TB', false, [88, 89, 93, 98, 83, 94, 95, 96]],
    ['Davante Adams', 'WR', 'LV', false, [87, 99, 96, 95, 86, 94, 99, 94]],
    ['Garrett Wilson', 'WR', 'NYJ', false, [93, 94, 92, 92, 92, 89, 93, 92]],
    ['Terry McLaurin', 'WR', 'WSH', false, [93, 92, 94, 94, 87, 92, 91, 96]],
    ['DK Metcalf', 'WR', 'SEA', false, [97, 83, 85, 93, 91, 86, 92, 90]],
    ['Deebo Samuel', 'WR', 'SF', false, [91, 85, 85, 86, 99, 89, 88, 84]],
    ['Drake London', 'WR', 'ATL', false, [86, 89, 92, 96, 86, 89, 92, 90]],
    ['Tee Higgins', 'WR', 'CIN', false, [89, 89, 92, 96, 84, 91, 90, 94]],
    ['DeVonta Smith', 'WR', 'PHI', false, [92, 96, 95, 90, 87, 93, 91, 96]],
    ['Zay Flowers', 'WR', 'BAL', false, [95, 91, 87, 81, 94, 86, 89, 88]],
    ['George Pickens', 'WR', 'PIT', false, [92, 84, 91, 97, 85, 88, 88, 95]],
    ['Cooper Kupp', 'WR', 'LAR', false, [85, 97, 96, 91, 93, 96, 93, 91]],
    ['Jerry Rice', 'WR', 'SF', true, [93, 99, 99, 96, 96, 99, 98, 99]],
    ['Randy Moss', 'WR', 'MIN', true, [99, 94, 96, 99, 93, 96, 96, 99]],
    ['Calvin Johnson', 'WR', 'DET', true, [97, 93, 96, 99, 93, 94, 98, 98]],
    ['Larry Fitzgerald', 'WR', 'ARI', true, [88, 96, 99, 98, 86, 98, 96, 98]],
    ['Terrell Owens', 'WR', 'SF', true, [94, 94, 91, 97, 96, 93, 97, 95]],
    ['Julio Jones', 'WR', 'ATL', true, [96, 94, 94, 97, 94, 94, 97, 97]],
    ['Antonio Brown', 'WR', 'PIT', true, [94, 99, 97, 92, 94, 95, 98, 97]],
    ['Cris Carter', 'WR', 'MIN', true, [85, 96, 99, 97, 82, 96, 95, 96]],
    ['Steve Smith Sr.', 'WR', 'CAR', true, [94, 93, 93, 95, 96, 95, 95, 95]],
  ],

  // Traits: [Speed & Burst, Elusiveness, Power, Vision, Receiving, Workhorse, Contact Balance, Pass Protection]
  RB: [
    ['Saquon Barkley', 'RB', 'PHI', false, [97, 97, 92, 94, 90, 93, 96, 88]],
    ['Derrick Henry', 'RB', 'BAL', false, [93, 81, 99, 93, 73, 98, 97, 86]],
    ['Christian McCaffrey', 'RB', 'SF', false, [93, 95, 84, 97, 99, 86, 91, 93]],
    ['Jahmyr Gibbs', 'RB', 'DET', false, [99, 96, 80, 91, 94, 85, 90, 82]],
    ['Bijan Robinson', 'RB', 'ATL', false, [93, 98, 87, 93, 94, 90, 96, 88]],
    ['Jonathan Taylor', 'RB', 'IND', false, [96, 89, 92, 94, 78, 91, 94, 84]],
    ['Josh Jacobs', 'RB', 'GB', false, [88, 89, 94, 92, 84, 94, 95, 90]],
    ['Kyren Williams', 'RB', 'LAR', false, [86, 89, 85, 94, 86, 93, 90, 94]],
    ['Breece Hall', 'RB', 'NYJ', false, [95, 91, 86, 89, 92, 86, 91, 84]],
    ["De'Von Achane", 'RB', 'MIA', false, [99, 94, 74, 89, 93, 78, 84, 74]],
    ['Alvin Kamara', 'RB', 'NO', false, [88, 95, 84, 93, 97, 88, 97, 86]],
    ['Joe Mixon', 'RB', 'HOU', false, [89, 88, 90, 91, 86, 91, 91, 86]],
    ['James Cook', 'RB', 'BUF', false, [95, 93, 79, 91, 90, 86, 88, 80]],
    ['David Montgomery', 'RB', 'DET', false, [84, 84, 95, 91, 82, 92, 95, 93]],
    ['Aaron Jones', 'RB', 'MIN', false, [91, 92, 82, 93, 92, 86, 90, 91]],
    ['Kenneth Walker III', 'RB', 'SEA', false, [95, 96, 87, 86, 80, 84, 94, 79]],
    ['James Conner', 'RB', 'ARI', false, [83, 83, 94, 90, 85, 87, 94, 91]],
    ['Bucky Irving', 'RB', 'TB', false, [91, 95, 84, 92, 88, 86, 95, 82]],
    ['Chuba Hubbard', 'RB', 'CAR', false, [90, 87, 88, 90, 81, 91, 90, 85]],
    ['Najee Harris', 'RB', 'PIT', false, [82, 81, 92, 84, 82, 95, 90, 89]],
    ['Barry Sanders', 'RB', 'DET', true, [97, 99, 82, 98, 86, 95, 99, 78]],
    ['Walter Payton', 'RB', 'CHI', true, [94, 96, 95, 99, 92, 99, 98, 98]],
    ['Jim Brown', 'RB', 'CLE', true, [95, 91, 99, 97, 85, 99, 99, 94]],
    ['LaDainian Tomlinson', 'RB', 'LAC', true, [95, 97, 90, 98, 97, 96, 95, 94]],
    ['Emmitt Smith', 'RB', 'DAL', true, [89, 92, 91, 99, 88, 99, 96, 97]],
    ['Adrian Peterson', 'RB', 'MIN', true, [97, 92, 98, 94, 75, 94, 97, 80]],
    ['Marshall Faulk', 'RB', 'LAR', true, [95, 96, 85, 97, 99, 92, 93, 96]],
    ['Marshawn Lynch', 'RB', 'SEA', true, [89, 90, 99, 92, 82, 93, 99, 91]],
    ['Chris Johnson', 'RB', 'TEN', true, [99, 94, 78, 90, 85, 90, 87, 79]],
    ['Bo Jackson', 'RB', 'LV', true, [99, 92, 97, 89, 81, 76, 96, 84]],
    ['Frank Gore', 'RB', 'SF', true, [86, 86, 92, 96, 84, 99, 94, 98]],
  ],

  // Traits: [Pass Rush, Speed & Range, Hit Power, Coverage, Football IQ, Game-Wrecker, Sure Tackling, Ball Hawk]
  DEF: [
    ['Myles Garrett', 'DE', 'CLE', false, [99, 92, 94, 65, 90, 98, 92, 86]],
    ['T.J. Watt', 'LB', 'PIT', false, [98, 89, 94, 77, 94, 99, 94, 96]],
    ['Micah Parsons', 'LB', 'DAL', false, [97, 97, 91, 80, 90, 96, 90, 87]],
    ['Maxx Crosby', 'DE', 'LV', false, [95, 89, 93, 66, 91, 95, 95, 84]],
    ['Nick Bosa', 'DE', 'SF', false, [96, 87, 92, 66, 92, 95, 93, 85]],
    ['Aidan Hutchinson', 'DE', 'DET', false, [96, 89, 91, 69, 91, 95, 92, 88]],
    ['Chris Jones', 'DT', 'KC', false, [96, 82, 94, 62, 93, 98, 90, 84]],
    ['Dexter Lawrence', 'DT', 'NYG', false, [94, 78, 96, 60, 90, 94, 94, 77]],
    ['Trey Hendrickson', 'DE', 'CIN', false, [96, 86, 89, 64, 89, 93, 89, 85]],
    ['Fred Warner', 'LB', 'SF', false, [82, 94, 92, 96, 98, 95, 98, 93]],
    ['Roquan Smith', 'LB', 'BAL', false, [83, 93, 94, 89, 95, 92, 98, 86]],
    ['Patrick Surtain II', 'CB', 'DEN', false, [62, 96, 83, 99, 96, 94, 93, 94]],
    ['Sauce Gardner', 'CB', 'NYJ', false, [60, 95, 80, 97, 93, 90, 89, 88]],
    ['Derek Stingley Jr.', 'CB', 'HOU', false, [62, 97, 81, 97, 92, 94, 89, 96]],
    ['Trent McDuffie', 'CB', 'KC', false, [76, 94, 86, 95, 94, 93, 95, 89]],
    ['Kyle Hamilton', 'S', 'BAL', false, [86, 93, 94, 93, 96, 95, 96, 92]],
    ['Derwin James', 'S', 'LAC', false, [84, 92, 96, 88, 92, 92, 94, 87]],
    ['Xavier McKinney', 'S', 'GB', false, [66, 93, 85, 95, 94, 92, 91, 97]],
    ['Kerby Joseph', 'S', 'DET', false, [62, 94, 84, 96, 92, 93, 88, 98]],
    ['Jalen Carter', 'DT', 'PHI', false, [94, 85, 95, 60, 88, 94, 91, 82]],
    ['Lawrence Taylor', 'LB', 'NYG', true, [99, 96, 98, 82, 95, 99, 97, 95]],
    ['Aaron Donald', 'DT', 'LAR', true, [99, 90, 97, 65, 96, 99, 96, 88]],
    ['Reggie White', 'DE', 'PHI', true, [99, 88, 98, 64, 95, 99, 97, 90]],
    ['Ray Lewis', 'LB', 'BAL', true, [86, 92, 99, 89, 99, 98, 99, 93]],
    ['Ed Reed', 'S', 'BAL', true, [70, 96, 91, 99, 99, 99, 92, 99]],
    ['Deion Sanders', 'CB', 'DAL', true, [60, 99, 72, 99, 95, 97, 74, 99]],
    ['Troy Polamalu', 'S', 'PIT', true, [84, 96, 97, 94, 98, 98, 96, 97]],
    ['Darrelle Revis', 'CB', 'NYJ', true, [62, 95, 82, 99, 97, 95, 94, 93]],
    ['Ronnie Lott', 'S', 'SF', true, [76, 94, 99, 95, 97, 97, 98, 98]],
    ['Brian Dawkins', 'S', 'PHI', true, [84, 94, 99, 92, 96, 97, 97, 96]],
    ['Luke Kuechly', 'LB', 'CAR', true, [82, 93, 94, 95, 99, 95, 99, 94]],
    ['J.J. Watt', 'DE', 'HOU', true, [98, 88, 96, 68, 94, 98, 96, 93]],
  ],
}

export function getBuildPool(pos: BuildPosition): BuildPlayerCandidate[] {
  return RAW_POOLS[pos].map(([name, posLabel, teamAbbr, isHistoric, stats]) => ({
    id: `${pos}:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    posLabel,
    teamAbbr,
    isHistoric,
    stats,
  }))
}

export function getArchetype(pos: BuildPosition, scores: number[]): string {
  const avg = scores.reduce((a, b) => a + b, 0) / (scores.length || 1)
  if (avg >= 95) {
    return pos === 'QB' ? 'Unanimous GOAT Quarterback' : pos === 'WR' ? 'Unstoppable Generational WR1' : pos === 'RB' ? 'All-Time Superhuman Back' : 'Defensive God of Football'
  }
  const ranked = scores.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v)
  const top = ranked[0]?.i ?? 0
  if (pos === 'QB') {
    if (top === 2 || top === 5) return 'Electric Dual-Threat Playmaker'
    if (top === 0 || top === 7) return 'Rocket-Arm Gunslinger'
    if (top === 3 || top === 4 || top === 6) return 'Ice-Cold Field General'
    return 'Surgical Pocket Maestro'
  }
  if (pos === 'WR') {
    if (top === 0 || top === 7) return 'Vertical Deep-Threat Burner'
    if (top === 1 || top === 2 || top === 6) return 'Un-guardable Route Technician'
    if (top === 3) return '50/50 Jump-Ball Monster'
    return 'Explosive YAC Superstar'
  }
  if (pos === 'RB') {
    if (top === 0 || top === 1) return 'Human Joystick Home-Run Back'
    if (top === 2 || top === 6) return 'Punishing Powerhouse Bruiser'
    if (top === 4 || top === 7) return 'Dual-Threat All-Purpose Weapon'
    return 'Complete Three-Down Bell-Cow'
  }
  if (top === 0) return 'Relentless Edge Game-Wrecker'
  if (top === 3 || top === 7) return 'Shutdown Lockdown Ball-Hawk'
  if (top === 2 || top === 6) return 'Bone-Crushing Defensive Enforcer'
  return 'All-Pro Defensive Quarterback'
}

export interface CareerProjection {
  verdict: string
  proBowls: number
  allPros: number
  rings: number
  mvps: number
}

export function projectCareer(ovr: number): CareerProjection {
  if (ovr >= 95) {
    return { verdict: 'First-Ballot Hall of Fame Legend', proBowls: 12, allPros: 8, rings: 3, mvps: 2 }
  }
  if (ovr >= 91) {
    return { verdict: 'Hall of Fame Superstar', proBowls: 9, allPros: 5, rings: 2, mvps: 1 }
  }
  if (ovr >= 87) {
    return { verdict: 'Perennial All-Pro Franchise Icon', proBowls: 7, allPros: 3, rings: 1, mvps: 0 }
  }
  if (ovr >= 83) {
    return { verdict: 'Multi-Time Pro Bowl Starter', proBowls: 4, allPros: 1, rings: 1, mvps: 0 }
  }
  if (ovr >= 78) {
    return { verdict: 'Solid NFL Starter', proBowls: 1, allPros: 0, rings: 0, mvps: 0 }
  }
  return { verdict: 'Rotational NFL Contributor', proBowls: 0, allPros: 0, rings: 0, mvps: 0 }
}
