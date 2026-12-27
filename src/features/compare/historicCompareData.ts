import type { PlayerProfile } from '../../api'
import { toDarkLogoUrl } from '../../api/mappers'
import type { LeagueId } from '../../lib/league'
import { CFB_TEAM_ID } from '../games/cfbData'

export interface HistoricCompareEntry {
  id: string
  league: LeagueId
  name: string
  jersey: string
  position: string
  positionName: string
  teamId: string
  teamAbbr: string
  teamName: string
  teamColor: string
  height: string
  weight: string
  college: string
  experience: string
  draft: string
  eraLabel: string
  /** Peak-season summary using exact ESPN stat labels so Legend vs Active compares 1-for-1. */
  peakStats: { label: string; value: string; rank?: string }[]
  /** All-time career resume shown in the Legacy comparison block. */
  legacy: {
    accolades: string
    titles: string
    careerTotals: string
  }
}

const NFL_TEAM_META: Record<string, { id: string; name: string; color: string }> = {
  ATL: { id: '1', name: 'Atlanta Falcons', color: '#a71930' },
  BUF: { id: '2', name: 'Buffalo Bills', color: '#00338d' },
  CHI: { id: '3', name: 'Chicago Bears', color: '#c83803' },
  CIN: { id: '4', name: 'Cincinnati Bengals', color: '#fb4f14' },
  CLE: { id: '5', name: 'Cleveland Browns', color: '#ff3c00' },
  DAL: { id: '6', name: 'Dallas Cowboys', color: '#041e42' },
  DEN: { id: '7', name: 'Denver Broncos', color: '#fb4f14' },
  DET: { id: '8', name: 'Detroit Lions', color: '#0076b6' },
  GB: { id: '9', name: 'Green Bay Packers', color: '#203731' },
  TEN: { id: '10', name: 'Tennessee Titans', color: '#4b92db' },
  IND: { id: '11', name: 'Indianapolis Colts', color: '#002c5f' },
  KC: { id: '12', name: 'Kansas City Chiefs', color: '#e31837' },
  LV: { id: '13', name: 'Las Vegas Raiders', color: '#a5acaf' },
  LAR: { id: '14', name: 'Los Angeles Rams', color: '#003594' },
  MIA: { id: '15', name: 'Miami Dolphins', color: '#008e97' },
  MIN: { id: '16', name: 'Minnesota Vikings', color: '#4f2683' },
  NE: { id: '17', name: 'New England Patriots', color: '#002244' },
  NO: { id: '18', name: 'New Orleans Saints', color: '#d3bc8d' },
  NYG: { id: '19', name: 'New York Giants', color: '#0b2265' },
  NYJ: { id: '20', name: 'New York Jets', color: '#125740' },
  PHI: { id: '21', name: 'Philadelphia Eagles', color: '#004c54' },
  ARI: { id: '22', name: 'Arizona Cardinals', color: '#97233f' },
  PIT: { id: '23', name: 'Pittsburgh Steelers', color: '#ffb612' },
  LAC: { id: '24', name: 'Los Angeles Chargers', color: '#0080c6' },
  SF: { id: '25', name: 'San Francisco 49ers', color: '#aa0000' },
  SEA: { id: '26', name: 'Seattle Seahawks', color: '#69be28' },
  TB: { id: '27', name: 'Tampa Bay Buccaneers', color: '#d50a0a' },
  WSH: { id: '28', name: 'Washington Commanders', color: '#5a1414' },
  CAR: { id: '29', name: 'Carolina Panthers', color: '#0085ca' },
  JAX: { id: '30', name: 'Jacksonville Jaguars', color: '#006778' },
  BAL: { id: '33', name: 'Baltimore Ravens', color: '#241773' },
  HOU: { id: '34', name: 'Houston Texans', color: '#a71930' },
}

const CFB_TEAM_META: Record<string, { name: string; color: string }> = {
  LSU: { name: 'LSU Tigers', color: '#461d7c' },
  AUB: { name: 'Auburn Tigers', color: '#e87722' },
  FLA: { name: 'Florida Gators', color: '#0021a5' },
  TEX: { name: 'Texas Longhorns', color: '#bf5700' },
  LOU: { name: 'Louisville Cardinals', color: '#ad0000' },
  USC: { name: 'USC Trojans', color: '#990000' },
  OU: { name: 'Oklahoma Sooners', color: '#841617' },
  CLEM: { name: 'Clemson Tigers', color: '#f56600' },
  'TA&M': { name: 'Texas A&M Aggies', color: '#500000' },
  ORE: { name: 'Oregon Ducks', color: '#154733' },
  TENN: { name: 'Tennessee Volunteers', color: '#ff8200' },
  STAN: { name: 'Stanford Cardinal', color: '#8c1515' },
  ALA: { name: 'Alabama Crimson Tide', color: '#9e1b32' },
  OSU: { name: 'Ohio State Buckeyes', color: '#bb0000' },
  OKST: { name: 'Oklahoma State Cowboys', color: '#ff7300' },
  UGA: { name: 'Georgia Bulldogs', color: '#ba0c2f' },
  BOIS: { name: 'Boise State Broncos', color: '#0033a0' },
  PSU: { name: 'Penn State Nittany Lions', color: '#041e42' },
  WIS: { name: 'Wisconsin Badgers', color: '#c5050c' },
  PITT: { name: 'Pittsburgh Panthers', color: '#003594' },
  GT: { name: 'Georgia Tech Yellow Jackets', color: '#b3a369' },
  COLO: { name: 'Colorado Buffaloes', color: '#cfb87c' },
  NEB: { name: 'Nebraska Cornhuskers', color: '#d00000' },
  MICH: { name: 'Michigan Wolverines', color: '#00274c' },
  MIA: { name: 'Miami Hurricanes', color: '#f47321' },
  FSU: { name: 'Florida State Seminoles', color: '#782f40' },
  TTU: { name: 'Texas Tech Red Raiders', color: '#cc0000' },
  BAY: { name: 'Baylor Bears', color: '#154734' },
  ND: { name: 'Notre Dame Fighting Irish', color: '#0c2340' },
  ARK: { name: 'Arkansas Razorbacks', color: '#9d2235' },
  BC: { name: 'Boston College Eagles', color: '#98002e' },
  MISS: { name: 'Ole Miss Rebels', color: '#ce1126' },
  IOWA: { name: 'Iowa Hawkeyes', color: '#ffcd00' },
  CAL: { name: 'California Golden Bears', color: '#003262' },
}

const POS_FULL: Record<string, string> = {
  QB: 'Quarterback',
  RB: 'Running Back',
  WR: 'Wide Receiver',
  TE: 'Tight End',
  DE: 'Defensive End',
  DT: 'Defensive Tackle',
  DL: 'Defensive Lineman',
  LB: 'Linebacker',
  CB: 'Cornerback',
  S: 'Safety',
}

type RawLegend = {
  name: string
  jersey: string
  pos: string
  abbr: string
  height: string
  weight: string
  college: string
  exp: string
  draft: string
  era: string
  stats: [string, string, string?][]
  accolades: string
  titles: string
  career: string
}

const makeNfl = (r: RawLegend): HistoricCompareEntry => {
  const tm = NFL_TEAM_META[r.abbr] ?? { id: '17', name: r.abbr, color: '#2ee59d' }
  const slug = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {
    id: `hist:nfl:${slug}`,
    league: 'nfl',
    name: r.name,
    jersey: r.jersey,
    position: r.pos,
    positionName: POS_FULL[r.pos] ?? r.pos,
    teamId: tm.id,
    teamAbbr: r.abbr,
    teamName: tm.name,
    teamColor: tm.color,
    height: r.height,
    weight: r.weight,
    college: r.college,
    experience: r.exp,
    draft: r.draft,
    eraLabel: r.era,
    peakStats: r.stats.map(([label, value, rank]) => ({ label, value, rank })),
    legacy: { accolades: r.accolades, titles: r.titles, careerTotals: r.career },
  }
}

const makeCfb = (r: RawLegend): HistoricCompareEntry => {
  const tid = CFB_TEAM_ID[r.abbr] ?? '333'
  const tm = CFB_TEAM_META[r.abbr] ?? { name: r.abbr, color: '#f5b335' }
  const slug = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {
    id: `hist:cfb:${slug}`,
    league: 'cfb',
    name: r.name,
    jersey: r.jersey,
    position: r.pos,
    positionName: POS_FULL[r.pos] ?? r.pos,
    teamId: tid,
    teamAbbr: r.abbr,
    teamName: tm.name,
    teamColor: tm.color,
    height: r.height,
    weight: r.weight,
    college: tm.name,
    experience: r.exp,
    draft: r.draft,
    eraLabel: r.era,
    peakStats: r.stats.map(([label, value, rank]) => ({ label, value, rank })),
    legacy: { accolades: r.accolades, titles: r.titles, careerTotals: r.career },
  }
}

const NFL_RAW: RawLegend[] = [
  // ---- NFL QUARTERBACKS ----
  {
    name: 'Tom Brady', jersey: '12', pos: 'QB', abbr: 'NE', height: `6' 4"`, weight: '225 lbs',
    college: 'Michigan', exp: '23 Seasons · 2000–2022', draft: '2000 Rd 6 · Pick 199',
    era: '2007 MVP Peak (16–0)',
    stats: [['Pass Yards', '4,806', '1st'], ['Touchdowns', '50', '1st'], ['INT', '8', '5th'], ['QBR', '87.0', '1st']],
    accolades: '3× NFL MVP · 5× SB MVP · 15× Pro Bowl', titles: '7× Super Bowl Champ',
    career: '89,214 Pass Yds · 649 TD · 212 INT',
  },
  {
    name: 'Peyton Manning', jersey: '18', pos: 'QB', abbr: 'DEN', height: `6' 5"`, weight: '230 lbs',
    college: 'Tennessee', exp: '18 Seasons · HOF', draft: '1998 Rd 1 · Pick 1',
    era: '2013 MVP Peak (Record 55 TD)',
    stats: [['Pass Yards', '5,477', '1st'], ['Touchdowns', '55', '1st'], ['INT', '10', '9th'], ['QBR', '79.3', '1st']],
    accolades: '5× NFL MVP · 7× 1st-Team All-Pro · 14× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '71,940 Pass Yds · 539 TD · 251 INT',
  },
  {
    name: 'Joe Montana', jersey: '16', pos: 'QB', abbr: 'SF', height: `6' 2"`, weight: '200 lbs',
    college: 'Notre Dame', exp: '16 Seasons · HOF', draft: '1979 Rd 3 · Pick 82',
    era: '1989 MVP Peak (112.4 RTG)',
    stats: [['Pass Yards', '3,521', '5th'], ['Touchdowns', '26', '2nd'], ['INT', '8', '2nd'], ['QBR', '84.5', '1st']],
    accolades: '2× NFL MVP · 3× SB MVP · 8× Pro Bowl', titles: '4× Super Bowl Champ (4–0)',
    career: '40,551 Pass Yds · 273 TD · 139 INT',
  },
  {
    name: 'Dan Marino', jersey: '13', pos: 'QB', abbr: 'MIA', height: `6' 4"`, weight: '224 lbs',
    college: 'Pittsburgh', exp: '17 Seasons · HOF', draft: '1983 Rd 1 · Pick 27',
    era: '1984 MVP Peak (5,084 Yds)',
    stats: [['Pass Yards', '5,084', '1st'], ['Touchdowns', '48', '1st'], ['INT', '17', '12th'], ['QBR', '83.2', '1st']],
    accolades: '1984 NFL MVP · 3× 1st-Team All-Pro · 9× Pro Bowl', titles: '1× AFC Champ',
    career: '61,361 Pass Yds · 420 TD · 252 INT',
  },
  {
    name: 'Drew Brees', jersey: '9', pos: 'QB', abbr: 'NO', height: `6' 0"`, weight: '209 lbs',
    college: 'Purdue', exp: '20 Seasons · HOF', draft: '2001 Rd 2 · Pick 32',
    era: '2011 OPOY Peak (5,476 Yds)',
    stats: [['Pass Yards', '5,476', '1st'], ['Touchdowns', '46', '1st'], ['INT', '14', '11th'], ['QBR', '82.3', '2nd']],
    accolades: '2× OPOY · SB XLIV MVP · 13× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '80,358 Pass Yds · 571 TD · 243 INT',
  },
  {
    name: 'Aaron Rodgers (Peak)', jersey: '12', pos: 'QB', abbr: 'GB', height: `6' 2"`, weight: '225 lbs',
    college: 'Cal', exp: '20+ Seasons · 4× MVP', draft: '2005 Rd 1 · Pick 24',
    era: '2011 MVP Peak (122.5 RTG)',
    stats: [['Pass Yards', '4,643', '5th'], ['Touchdowns', '45', '2nd'], ['INT', '6', '1st'], ['QBR', '85.5', '1st']],
    accolades: '4× NFL MVP · SB XLV MVP · 10× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '62,952+ Pass Yds · 503+ TD · 116 INT',
  },
  {
    name: 'Brett Favre', jersey: '4', pos: 'QB', abbr: 'GB', height: `6' 2"`, weight: '222 lbs',
    college: 'Southern Miss', exp: '20 Seasons · HOF', draft: '1991 Rd 2 · Pick 33',
    era: '1995–97 3× Consecutive MVP',
    stats: [['Pass Yards', '4,413', '1st'], ['Touchdowns', '38', '1st'], ['INT', '13', '10th'], ['QBR', '76.4', '2nd']],
    accolades: '3× NFL MVP · 11× Pro Bowl · 297 Consecutive Starts', titles: '1× Super Bowl Champ',
    career: '71,838 Pass Yds · 508 TD · 336 INT',
  },
  {
    name: 'John Elway', jersey: '7', pos: 'QB', abbr: 'DEN', height: `6' 3"`, weight: '215 lbs',
    college: 'Stanford', exp: '16 Seasons · HOF', draft: '1983 Rd 1 · Pick 1',
    era: '1993 Peak · Back-to-Back SB',
    stats: [['Pass Yards', '4,030', '1st'], ['Touchdowns', '25', '2nd'], ['INT', '10', '4th'], ['QBR', '75.8', '3rd']],
    accolades: '1987 NFL MVP · SB XXXIII MVP · 9× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '51,475 Pass Yds · 300 TD · 226 INT',
  },
  {
    name: 'Steve Young', jersey: '8', pos: 'QB', abbr: 'SF', height: `6' 2"`, weight: '215 lbs',
    college: 'BYU', exp: '15 Seasons · HOF', draft: '1984 USFL / 1984 Supp.',
    era: '1994 MVP Peak (112.8 RTG)',
    stats: [['Pass Yards', '3,969', '3rd'], ['Touchdowns', '35', '1st'], ['INT', '10', '4th'], ['QBR', '85.1', '1st']],
    accolades: '2× NFL MVP · SB XXIX MVP (6 TD) · 7× Pro Bowl', titles: '3× Super Bowl Champ',
    career: '33,124 Pass Yds · 232 TD · 4,239 Rush Yds',
  },
  {
    name: 'Kurt Warner', jersey: '13', pos: 'QB', abbr: 'LAR', height: `6' 2"`, weight: '214 lbs',
    college: 'Northern Iowa', exp: '12 Seasons · HOF', draft: 'Undrafted (1994)',
    era: '1999 MVP · Greatest Show on Turf',
    stats: [['Pass Yards', '4,353', '2nd'], ['Touchdowns', '41', '1st'], ['INT', '13', '9th'], ['QBR', '81.2', '1st']],
    accolades: '2× NFL MVP · SB XXXIV MVP · 4× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '32,344 Pass Yds · 208 TD · 128 INT',
  },
  {
    name: 'Cam Newton', jersey: '1', pos: 'QB', abbr: 'CAR', height: `6' 5"`, weight: '245 lbs',
    college: 'Auburn', exp: '11 Seasons · 2011–2021', draft: '2011 Rd 1 · Pick 1',
    era: '2015 MVP Peak (15–1 · 45 Tot TD)',
    stats: [['Pass Yards', '3,837', '15th'], ['Touchdowns', '35', '2nd'], ['INT', '10', '6th'], ['QBR', '73.4', '4th']],
    accolades: '2015 NFL MVP · OPOY · 3× Pro Bowl', titles: '1× NFC Champ',
    career: '32,382 Pass Yds · 5,628 Rush Yds · 75 Rush TD',
  },
  {
    name: 'Michael Vick', jersey: '7', pos: 'QB', abbr: 'PHI', height: `6' 0"`, weight: '215 lbs',
    college: 'Virginia Tech', exp: '13 Seasons · 2001–2015', draft: '2001 Rd 1 · Pick 1',
    era: '2010 Comeback POY Peak',
    stats: [['Pass Yards', '3,018', '17th'], ['Touchdowns', '21', '11th'], ['INT', '6', '2nd'], ['QBR', '73.5', '4th']],
    accolades: '4× Pro Bowl · 1st 1,000-Yard Rushing QB', titles: 'NFC Title Game',
    career: '22,464 Pass Yds · 6,109 Rush Yds · 169 Tot TD',
  },
  {
    name: 'Ben Roethlisberger', jersey: '7', pos: 'QB', abbr: 'PIT', height: `6' 5"`, weight: '240 lbs',
    college: 'Miami (OH)', exp: '18 Seasons · 2004–2021', draft: '2004 Rd 1 · Pick 11',
    era: '2018 Passing Leader (5,129 Yds)',
    stats: [['Pass Yards', '5,129', '1st'], ['Touchdowns', '34', '5th'], ['INT', '16', '28th'], ['QBR', '71.0', '7th']],
    accolades: '6× Pro Bowl · 2× Passing Yards Leader', titles: '2× Super Bowl Champ',
    career: '64,088 Pass Yds · 418 TD · 211 INT',
  },
  {
    name: 'Eli Manning', jersey: '10', pos: 'QB', abbr: 'NYG', height: `6' 5"`, weight: '218 lbs',
    college: 'Ole Miss', exp: '16 Seasons · 2004–2019', draft: '2004 Rd 1 · Pick 1',
    era: '2011 Super Bowl XLVI Peak',
    stats: [['Pass Yards', '4,933', '4th'], ['Touchdowns', '29', '6th'], ['INT', '16', '24th'], ['QBR', '68.8', '9th']],
    accolades: '2× Super Bowl MVP · 4× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '57,023 Pass Yds · 366 TD · 244 INT',
  },
  {
    name: 'Andrew Luck', jersey: '12', pos: 'QB', abbr: 'IND', height: `6' 4"`, weight: '240 lbs',
    college: 'Stanford', exp: '6 Seasons · 2012–2018', draft: '2012 Rd 1 · Pick 1',
    era: '2014 TD Leader (40 Pass TD)',
    stats: [['Pass Yards', '4,761', '3rd'], ['Touchdowns', '40', '1st'], ['INT', '16', '25th'], ['QBR', '69.3', '9th']],
    accolades: '4× Pro Bowl · 2018 Comeback POY', titles: 'AFC Title Game',
    career: '23,671 Pass Yds · 171 TD · 83 INT',
  },
  {
    name: 'Matt Ryan', jersey: '2', pos: 'QB', abbr: 'ATL', height: `6' 4"`, weight: '217 lbs',
    college: 'Boston College', exp: '15 Seasons · 2008–2022', draft: '2008 Rd 1 · Pick 3',
    era: '2016 NFL MVP Peak (117.1 RTG)',
    stats: [['Pass Yards', '4,944', '2nd'], ['Touchdowns', '38', '2nd'], ['INT', '7', '4th'], ['QBR', '83.3', '1st']],
    accolades: '2016 NFL MVP · OPOY · 4× Pro Bowl', titles: '1× NFC Champ',
    career: '62,792 Pass Yds · 381 TD · 183 INT',
  },

  // ---- NFL RUNNING BACKS ----
  {
    name: 'Barry Sanders', jersey: '20', pos: 'RB', abbr: 'DET', height: `5' 8"`, weight: '200 lbs',
    college: 'Oklahoma State', exp: '10 Seasons · HOF', draft: '1989 Rd 1 · Pick 3',
    era: '1997 MVP Peak (2,053 Rush Yds)',
    stats: [['Rushing Attempts', '335', '4th'], ['Rush Yards', '2,053', '1st'], ['Rushing Touchdowns', '11', '4th'], ['YDS/RA', '6.1', '1st']],
    accolades: '1997 NFL MVP · 10× Pro Bowl · 6× 1st-Team All-Pro', titles: '4× Rushing Champ',
    career: '15,269 Rush Yds · 5.0 YPC · 109 Tot TD',
  },
  {
    name: 'Walter Payton', jersey: '34', pos: 'RB', abbr: 'CHI', height: `5' 10"`, weight: '200 lbs',
    college: 'Jackson State', exp: '13 Seasons · HOF', draft: '1975 Rd 1 · Pick 4',
    era: '1977 MVP Peak (1,852 Yds in 14 G)',
    stats: [['Rushing Attempts', '339', '1st'], ['Rush Yards', '1,852', '1st'], ['Rushing Touchdowns', '14', '1st'], ['YDS/RA', '5.5', '1st']],
    accolades: '1977 NFL MVP · 9× Pro Bowl · 5× 1st-Team All-Pro', titles: '1× Super Bowl Champ',
    career: '16,726 Rush Yds · 4,538 Rec Yds · 125 Tot TD',
  },
  {
    name: 'Jim Brown', jersey: '32', pos: 'RB', abbr: 'CLE', height: `6' 2"`, weight: '232 lbs',
    college: 'Syracuse', exp: '9 Seasons · HOF', draft: '1957 Rd 1 · Pick 6',
    era: '1963 Peak (1,863 Yds in 14 G)',
    stats: [['Rushing Attempts', '291', '1st'], ['Rush Yards', '1,863', '1st'], ['Rushing Touchdowns', '12', '1st'], ['YDS/RA', '6.4', '1st']],
    accolades: '3× NFL MVP · 8× 1st-Team All-Pro · 8× Rushing Champ', titles: '1964 NFL Champ',
    career: '12,312 Rush Yds · 5.2 YPC · 126 Tot TD',
  },
  {
    name: 'LaDainian Tomlinson', jersey: '21', pos: 'RB', abbr: 'LAC', height: `5' 10"`, weight: '215 lbs',
    college: 'TCU', exp: '11 Seasons · HOF', draft: '2001 Rd 1 · Pick 5',
    era: '2006 MVP Peak (31 Tot TDs)',
    stats: [['Rushing Attempts', '348', '2nd'], ['Rush Yards', '1,815', '1st'], ['Rushing Touchdowns', '28', '1st'], ['YDS/RA', '5.2', '3rd']],
    accolades: '2006 NFL MVP · 3× 1st-Team All-Pro · 5× Pro Bowl', titles: '2× Rushing Champ',
    career: '13,684 Rush Yds · 145 Rush TD · 162 Tot TD',
  },
  {
    name: 'Emmitt Smith', jersey: '22', pos: 'RB', abbr: 'DAL', height: `5' 9"`, weight: '216 lbs',
    college: 'Florida', exp: '15 Seasons · HOF', draft: '1990 Rd 1 · Pick 17',
    era: '1995 Peak (1,773 Yds · 25 TD)',
    stats: [['Rushing Attempts', '377', '1st'], ['Rush Yards', '1,773', '1st'], ['Rushing Touchdowns', '25', '1st'], ['YDS/RA', '4.7', '5th']],
    accolades: '1993 NFL MVP · SB XXVIII MVP · 8× Pro Bowl', titles: '3× Super Bowl Champ',
    career: '18,355 Rush Yds (All-Time #1) · 164 Rush TD',
  },
  {
    name: 'Adrian Peterson', jersey: '28', pos: 'RB', abbr: 'MIN', height: `6' 1"`, weight: '220 lbs',
    college: 'Oklahoma', exp: '15 Seasons · 2007–2021', draft: '2007 Rd 1 · Pick 7',
    era: '2012 MVP Peak (2,097 Rush Yds)',
    stats: [['Rushing Attempts', '348', '2nd'], ['Rush Yards', '2,097', '1st'], ['Rushing Touchdowns', '12', '3rd'], ['YDS/RA', '6.0', '1st']],
    accolades: '2012 NFL MVP · 4× 1st-Team All-Pro · 7× Pro Bowl', titles: '3× Rushing Champ',
    career: '14,918 Rush Yds · 120 Rush TD',
  },
  {
    name: 'Marshall Faulk', jersey: '28', pos: 'RB', abbr: 'LAR', height: `5' 10"`, weight: '211 lbs',
    college: 'San Diego State', exp: '12 Seasons · HOF', draft: '1994 Rd 1 · Pick 2',
    era: '2000 MVP Peak (2,189 Scrimmage)',
    stats: [['Rushing Attempts', '253', '14th'], ['Rush Yards', '1,359', '6th'], ['Rushing Touchdowns', '18', '1st'], ['YDS/RA', '5.4', '1st']],
    accolades: '2000 NFL MVP · 3× OPOY · 7× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '12,279 Rush Yds · 6,875 Rec Yds · 136 Tot TD',
  },
  {
    name: 'Eric Dickerson', jersey: '29', pos: 'RB', abbr: 'LAR', height: `6' 3"`, weight: '220 lbs',
    college: 'SMU', exp: '11 Seasons · HOF', draft: '1983 Rd 1 · Pick 2',
    era: '1984 Record Season (2,105 Yds)',
    stats: [['Rushing Attempts', '379', '1st'], ['Rush Yards', '2,105', '1st'], ['Rushing Touchdowns', '14', '2nd'], ['YDS/RA', '5.6', '1st']],
    accolades: '1986 OPOY · 5× 1st-Team All-Pro · 6× Pro Bowl', titles: 'NFL Single-Season Record',
    career: '13,259 Rush Yds · 90 Rush TD',
  },
  {
    name: 'Terrell Davis', jersey: '30', pos: 'RB', abbr: 'DEN', height: `5' 11"`, weight: '210 lbs',
    college: 'Georgia', exp: '7 Seasons · HOF', draft: '1995 Rd 6 · Pick 196',
    era: '1998 MVP Peak (2,008 Yds · 21 TD)',
    stats: [['Rushing Attempts', '392', '2nd'], ['Rush Yards', '2,008', '1st'], ['Rushing Touchdowns', '21', '1st'], ['YDS/RA', '5.1', '2nd']],
    accolades: '1998 NFL MVP · SB XXXII MVP · 2× OPOY', titles: '2× Super Bowl Champ',
    career: '7,607 Rush Yds · 60 Rush TD · 142.5 Playoff YPG',
  },
  {
    name: 'Marshawn Lynch', jersey: '24', pos: 'RB', abbr: 'SEA', height: `5' 11"`, weight: '215 lbs',
    college: 'Cal', exp: '12 Seasons · 2007–2019', draft: '2007 Rd 1 · Pick 12',
    era: '2012 Beast Mode Peak',
    stats: [['Rushing Attempts', '315', '3rd'], ['Rush Yards', '1,590', '3rd'], ['Rushing Touchdowns', '11', '5th'], ['YDS/RA', '5.0', '4th']],
    accolades: '5× Pro Bowl · 2× Rush TD Leader · Beast Quake', titles: '1× Super Bowl Champ',
    career: '10,413 Rush Yds · 85 Rush TD',
  },

  // ---- NFL WIDE RECEIVERS & TIGHT ENDS ----
  {
    name: 'Jerry Rice', jersey: '80', pos: 'WR', abbr: 'SF', height: `6' 2"`, weight: '200 lbs',
    college: 'Mississippi Valley St.', exp: '20 Seasons · HOF', draft: '1985 Rd 1 · Pick 16',
    era: '1995 Peak (1,848 Yds · 15 TD)',
    stats: [['Receptions', '122', '2nd'], ['Rec. Yards', '1,848', '1st'], ['Receiving Touchdowns', '15', '2nd'], ['YDS/R', '15.1', '6th']],
    accolades: '2× OPOY · SB XXIII MVP · 10× 1st-Team All-Pro · 13× Pro Bowl', titles: '3× Super Bowl Champ',
    career: '1,549 Rec · 22,895 Yds · 208 Tot TD (All-Time #1)',
  },
  {
    name: 'Randy Moss', jersey: '81', pos: 'WR', abbr: 'NE', height: `6' 4"`, weight: '210 lbs',
    college: 'Marshall', exp: '14 Seasons · HOF', draft: '1998 Rd 1 · Pick 21',
    era: '2007 Record Peak (23 Rec TDs)',
    stats: [['Receptions', '98', '5th'], ['Rec. Yards', '1,493', '2nd'], ['Receiving Touchdowns', '23', '1st'], ['YDS/R', '15.2', '7th']],
    accolades: '4× 1st-Team All-Pro · 6× Pro Bowl · 5× Rec TD Leader', titles: 'Single-Season 23 TD Record',
    career: '982 Rec · 15,292 Yds · 156 Rec TD',
  },
  {
    name: 'Calvin Johnson', jersey: '81', pos: 'WR', abbr: 'DET', height: `6' 5"`, weight: '237 lbs',
    college: 'Georgia Tech', exp: '9 Seasons · HOF', draft: '2007 Rd 1 · Pick 2',
    era: '2012 Record Peak (1,964 Rec Yds)',
    stats: [['Receptions', '122', '1st'], ['Rec. Yards', '1,964', '1st'], ['Receiving Touchdowns', '5', '35th'], ['YDS/R', '16.1', '5th']],
    accolades: '3× 1st-Team All-Pro · 6× Pro Bowl · Megatron', titles: 'NFL Single-Season Rec Yds Record',
    career: '731 Rec · 11,619 Yds · 83 Rec TD',
  },
  {
    name: 'Terrell Owens', jersey: '81', pos: 'WR', abbr: 'SF', height: `6' 3"`, weight: '224 lbs',
    college: 'Chattanooga', exp: '15 Seasons · HOF', draft: '1996 Rd 3 · Pick 89',
    era: '2001 Peak (1,412 Yds · 16 TD)',
    stats: [['Receptions', '93', '8th'], ['Rec. Yards', '1,412', '3rd'], ['Receiving Touchdowns', '16', '1st'], ['YDS/R', '15.2', '9th']],
    accolades: '5× 1st-Team All-Pro · 6× Pro Bowl · 3× Rec TD Leader', titles: '1× NFC Champ',
    career: '1,078 Rec · 15,934 Yds · 153 Rec TD',
  },
  {
    name: 'Larry Fitzgerald', jersey: '11', pos: 'WR', abbr: 'ARI', height: `6' 3"`, weight: '218 lbs',
    college: 'Pittsburgh', exp: '17 Seasons · 2004–2020', draft: '2004 Rd 1 · Pick 3',
    era: '2008 Peak (1,431 Yds · 12 TD)',
    stats: [['Receptions', '96', '5th'], ['Rec. Yards', '1,431', '2nd'], ['Receiving Touchdowns', '12', '1st'], ['YDS/R', '14.9', '10th']],
    accolades: '11× Pro Bowl · Walter Payton MOTY · 29 Drops Total', titles: '1× NFC Champ',
    career: '1,432 Rec (#2 All-Time) · 17,492 Yds · 121 TD',
  },
  {
    name: 'Julio Jones', jersey: '11', pos: 'WR', abbr: 'ATL', height: `6' 3"`, weight: '220 lbs',
    college: 'Alabama', exp: '13 Seasons · 2011–2023', draft: '2011 Rd 1 · Pick 6',
    era: '2015 Peak (136 Rec · 1,871 Yds)',
    stats: [['Receptions', '136', '1st'], ['Rec. Yards', '1,871', '1st'], ['Receiving Touchdowns', '8', '16th'], ['YDS/R', '13.8', '18th']],
    accolades: '2× 1st-Team All-Pro · 7× Pro Bowl · 2× Rec Yds Leader', titles: '1× NFC Champ',
    career: '914 Rec · 13,703 Yds · 66 Rec TD',
  },
  {
    name: 'Antonio Brown', jersey: '84', pos: 'WR', abbr: 'PIT', height: `5' 10"`, weight: '185 lbs',
    college: 'Central Michigan', exp: '12 Seasons · 2010–2021', draft: '2010 Rd 6 · Pick 195',
    era: '2015 Peak (136 Rec · 1,834 Yds)',
    stats: [['Receptions', '136', '1st'], ['Rec. Yards', '1,834', '2nd'], ['Receiving Touchdowns', '10', '9th'], ['YDS/R', '13.5', '20th']],
    accolades: '4× 1st-Team All-Pro · 7× Pro Bowl · 2× Rec Yds Leader', titles: '1× Super Bowl Champ',
    career: '928 Rec · 12,291 Yds · 83 Rec TD',
  },
  {
    name: 'Marvin Harrison', jersey: '88', pos: 'WR', abbr: 'IND', height: `6' 0"`, weight: '185 lbs',
    college: 'Syracuse', exp: '13 Seasons · HOF', draft: '1996 Rd 1 · Pick 19',
    era: '2002 Peak (143 Rec · 1,722 Yds)',
    stats: [['Receptions', '143', '1st'], ['Rec. Yards', '1,722', '1st'], ['Receiving Touchdowns', '11', '3rd'], ['YDS/R', '12.0', '25th']],
    accolades: '3× 1st-Team All-Pro · 8× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '1,102 Rec · 14,580 Yds · 128 Rec TD',
  },
  {
    name: 'Rob Gronkowski', jersey: '87', pos: 'TE', abbr: 'NE', height: `6' 6"`, weight: '265 lbs',
    college: 'Arizona', exp: '11 Seasons · 2010–2021', draft: '2010 Rd 2 · Pick 42',
    era: '2011 TE Record Peak (17 Rec TD)',
    stats: [['Receptions', '90', '6th'], ['Rec. Yards', '1,327', '6th'], ['Receiving Touchdowns', '17', '1st'], ['YDS/R', '14.7', '11th']],
    accolades: '4× 1st-Team All-Pro · 5× Pro Bowl · All-Time TE TD King', titles: '4× Super Bowl Champ',
    career: '621 Rec · 9,286 Yds · 92 Rec TD',
  },
  {
    name: 'Tony Gonzalez', jersey: '88', pos: 'TE', abbr: 'KC', height: `6' 5"`, weight: '247 lbs',
    college: 'Cal', exp: '17 Seasons · HOF', draft: '1997 Rd 1 · Pick 13',
    era: '2004 Peak (102 Rec · 1,258 Yds)',
    stats: [['Receptions', '102', '1st'], ['Rec. Yards', '1,258', '8th'], ['Receiving Touchdowns', '7', '20th'], ['YDS/R', '12.3', '24th']],
    accolades: '6× 1st-Team All-Pro · 14× Pro Bowl · NFL 100 Team', titles: 'All-Time TE Yards & Rec #1',
    career: '1,325 Rec · 15,127 Yds · 111 Rec TD',
  },

  // ---- NFL DEFENSE ----
  {
    name: 'Lawrence Taylor', jersey: '56', pos: 'LB', abbr: 'NYG', height: `6' 3"`, weight: '243 lbs',
    college: 'North Carolina', exp: '13 Seasons · HOF', draft: '1981 Rd 1 · Pick 2',
    era: '1986 NFL MVP Peak (20.5 Sacks)',
    stats: [['SOLO', '79', '4th'], ['Sacks', '20.5', '1st'], ['Forced Fumbles', '4', '4th'], ['Interceptions', '0', '—']],
    accolades: '1986 NFL MVP · 3× DPOY · 8× 1st-Team All-Pro · 10× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '132.5 Official Sacks · 1,088 Tkl · 33 FF',
  },
  {
    name: 'Aaron Donald', jersey: '99', pos: 'DT', abbr: 'LAR', height: `6' 1"`, weight: '280 lbs',
    college: 'Pittsburgh', exp: '10 Seasons · 2014–2023', draft: '2014 Rd 1 · Pick 13',
    era: '2018 DPOY Peak (20.5 Sacks)',
    stats: [['SOLO', '41', '—'], ['Sacks', '20.5', '1st'], ['Forced Fumbles', '4', '5th'], ['Interceptions', '0', '—']],
    accolades: '3× DPOY · 8× 1st-Team All-Pro · 10× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '111.0 Sacks · 176 TFL · 24 FF',
  },
  {
    name: 'Reggie White', jersey: '92', pos: 'DE', abbr: 'PHI', height: `6' 5"`, weight: '300 lbs',
    college: 'Tennessee', exp: '15 Seasons · HOF', draft: '1984 Supp. Rd 1 · Pick 4',
    era: '1987 DPOY Peak (21 Sacks in 12 G)',
    stats: [['SOLO', '54', '—'], ['Sacks', '21.0', '1st'], ['Forced Fumbles', '4', '3rd'], ['Interceptions', '0', '—']],
    accolades: '2× DPOY · 8× 1st-Team All-Pro · 13× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '198.0 Sacks (#2 All-Time) · 1,111 Tkl · 33 FF',
  },
  {
    name: 'J.J. Watt', jersey: '99', pos: 'DE', abbr: 'HOU', height: `6' 5"`, weight: '288 lbs',
    college: 'Wisconsin', exp: '12 Seasons · 2011–2022', draft: '2011 Rd 1 · Pick 11',
    era: '2014 Unanimous DPOY Peak (20.5 SCK)',
    stats: [['SOLO', '59', '—'], ['Sacks', '20.5', '2nd'], ['Forced Fumbles', '4', '4th'], ['Interceptions', '1', '—']],
    accolades: '3× DPOY · 5× 1st-Team All-Pro · 5× Pro Bowl', titles: '2× 20+ Sack Seasons',
    career: '114.5 Sacks · 195 TFL · 27 FF',
  },
  {
    name: 'Ray Lewis', jersey: '52', pos: 'LB', abbr: 'BAL', height: `6' 1"`, weight: '240 lbs',
    college: 'Miami', exp: '17 Seasons · HOF', draft: '1996 Rd 1 · Pick 26',
    era: '2000 DPOY & SB XXXV MVP',
    stats: [['SOLO', '108', '1st'], ['Sacks', '3.0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '2', '—']],
    accolades: '2× DPOY · SB XXXV MVP · 7× 1st-Team All-Pro · 13× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '2,059 Tackles · 41.5 Sacks · 31 INT · 19 FF',
  },
  {
    name: 'Ed Reed', jersey: '20', pos: 'S', abbr: 'BAL', height: `5' 11"`, weight: '205 lbs',
    college: 'Miami', exp: '12 Seasons · HOF', draft: '2002 Rd 1 · Pick 24',
    era: '2004 DPOY Peak (9 INT · 358 Yds)',
    stats: [['SOLO', '62', '—'], ['Sacks', '2.0', '—'], ['Forced Fumbles', '3', '—'], ['Interceptions', '9', '1st']],
    accolades: '2004 DPOY · 5× 1st-Team All-Pro · 9× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '64 INT · 1,590 INT Ret Yds (Record) · 13 Def TD',
  },
  {
    name: 'Deion Sanders', jersey: '21', pos: 'CB', abbr: 'SF', height: `6' 1"`, weight: '195 lbs',
    college: 'Florida State', exp: '14 Seasons · HOF', draft: '1989 Rd 1 · Pick 5',
    era: '1994 DPOY Peak (6 INT · 3 TD)',
    stats: [['SOLO', '33', '—'], ['Sacks', '0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '6', '5th']],
    accolades: '1994 DPOY · 6× 1st-Team All-Pro · 8× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '53 INT · 22 Career Return/Def TDs',
  },
  {
    name: 'Troy Polamalu', jersey: '43', pos: 'S', abbr: 'PIT', height: `5' 10"`, weight: '207 lbs',
    college: 'USC', exp: '12 Seasons · HOF', draft: '2003 Rd 1 · Pick 16',
    era: '2010 DPOY Peak (7 INT)',
    stats: [['SOLO', '49', '—'], ['Sacks', '1.0', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '7', '2nd']],
    accolades: '2010 DPOY · 4× 1st-Team All-Pro · 8× Pro Bowl', titles: '2× Super Bowl Champ',
    career: '770 Tackles · 32 INT · 12.0 Sacks · 14 FF',
  },
  {
    name: 'Charles Woodson', jersey: '21', pos: 'CB', abbr: 'GB', height: `6' 1"`, weight: '202 lbs',
    college: 'Michigan', exp: '18 Seasons · HOF', draft: '1998 Rd 1 · Pick 4',
    era: '2009 DPOY Peak (9 INT · 3 TD)',
    stats: [['SOLO', '61', '—'], ['Sacks', '2.0', '—'], ['Forced Fumbles', '4', '4th'], ['Interceptions', '9', '1st']],
    accolades: '2009 DPOY · 4× 1st-Team All-Pro · 9× Pro Bowl', titles: '1× Super Bowl Champ',
    career: '65 INT · 20.0 Sacks · 33 FF · 13 Def TD',
  },
  {
    name: 'Luke Kuechly', jersey: '59', pos: 'LB', abbr: 'CAR', height: `6' 3"`, weight: '238 lbs',
    college: 'Boston College', exp: '8 Seasons · 2012–2019', draft: '2012 Rd 1 · Pick 9',
    era: '2013 DPOY Peak (156 Tackles)',
    stats: [['SOLO', '93', '4th'], ['Sacks', '2.0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '4', '—']],
    accolades: '2013 DPOY · 5× 1st-Team All-Pro · 7× Pro Bowl', titles: '1× NFC Champ',
    career: '1,092 Tackles · 18 INT · 12.5 Sacks',
  },
]

const CFB_RAW: RawLegend[] = [
  // ---- CFB QUARTERBACKS ----
  {
    name: 'Joe Burrow (LSU)', jersey: '9', pos: 'QB', abbr: 'LSU', height: `6' 4"`, weight: '216 lbs',
    college: 'LSU', exp: '2019 Heisman Winner', draft: '2020 NFL Draft #1 Overall',
    era: '2019 Historic 15–0 Season',
    stats: [['Pass Yards', '5,671', '1st'], ['Touchdowns', '60', '1st'], ['INT', '6', '—']],
    accolades: '2019 Heisman Trophy · Maxwell · Davey O’Brien', titles: '2019 CFP National Champ (15–0)',
    career: '8,852 Pass Yds · 78 TD · 11 INT (College)',
  },
  {
    name: 'Cam Newton (AUB)', jersey: '2', pos: 'QB', abbr: 'AUB', height: `6' 6"`, weight: '250 lbs',
    college: 'Auburn', exp: '2010 Heisman Winner', draft: '2011 NFL Draft #1 Overall',
    era: '2010 Unbeaten 14–0 Season',
    stats: [['Pass Yards', '2,854', '—'], ['Touchdowns', '30', '—'], ['INT', '7', '—']],
    accolades: '2010 Heisman Trophy · Maxwell · 1,473 Rush Yds & 20 Rush TD', titles: '2010 BCS National Champ (14–0)',
    career: '2,908 Pass Yds · 1,586 Rush Yds · 51 Tot TD',
  },
  {
    name: 'Tim Tebow', jersey: '15', pos: 'QB', abbr: 'FLA', height: `6' 3"`, weight: '245 lbs',
    college: 'Florida', exp: '2007 Heisman · 4 Seasons', draft: '2010 NFL Draft Rd 1 · Pick 25',
    era: '2007 Heisman Season (55 Tot TD)',
    stats: [['Pass Yards', '3,286', '—'], ['Touchdowns', '32', '—'], ['INT', '6', '—']],
    accolades: '2007 Heisman · 2× Maxwell · 1st 20 Pass / 20 Rush TD', titles: '2× BCS National Champ',
    career: '9,285 Pass Yds · 2,947 Rush Yds · 145 Tot TD',
  },
  {
    name: 'Vince Young', jersey: '10', pos: 'QB', abbr: 'TEX', height: `6' 5"`, weight: '233 lbs',
    college: 'Texas', exp: '2005 Rose Bowl Legend', draft: '2006 NFL Draft Rd 1 · Pick 3',
    era: '2005 13–0 National Title Season',
    stats: [['Pass Yards', '3,036', '—'], ['Touchdowns', '26', '—'], ['INT', '10', '—']],
    accolades: 'Maxwell · Davey O’Brien · 2× Rose Bowl MVP', titles: '2005 BCS National Champ (13–0)',
    career: '6,040 Pass Yds · 3,127 Rush Yds · 81 Tot TD',
  },
  {
    name: 'Lamar Jackson (LOU)', jersey: '8', pos: 'QB', abbr: 'LOU', height: `6' 3"`, weight: '212 lbs',
    college: 'Louisville', exp: '2016 Heisman Winner', draft: '2018 NFL Draft Rd 1 · Pick 32',
    era: '2016 Heisman (51 Tot TD)',
    stats: [['Pass Yards', '3,543', '—'], ['Touchdowns', '30', '—'], ['INT', '9', '—']],
    accolades: '2016 Heisman · Maxwell · 1,571 Rush Yds & 21 Rush TD', titles: '2× ACC Player of the Year',
    career: '9,043 Pass Yds · 4,132 Rush Yds · 119 Tot TD',
  },
  {
    name: 'Jayden Daniels (LSU)', jersey: '5', pos: 'QB', abbr: 'LSU', height: `6' 4"`, weight: '210 lbs',
    college: 'LSU / Arizona St.', exp: '2023 Heisman Winner', draft: '2024 NFL Draft Rd 1 · Pick 2',
    era: '2023 Heisman (208.0 RTG Record)',
    stats: [['Pass Yards', '3,812', '5th'], ['Touchdowns', '40', '1st'], ['INT', '4', '1st']],
    accolades: '2023 Heisman · Walter Camp · 1,134 Rush Yds & 10 Rush TD', titles: 'FBS Record 208.0 Passer Rating',
    career: '12,749 Pass Yds · 3,307 Rush Yds · 123 Tot TD',
  },
  {
    name: 'Caleb Williams (USC)', jersey: '13', pos: 'QB', abbr: 'USC', height: `6' 1"`, weight: '215 lbs',
    college: 'USC / Oklahoma', exp: '2022 Heisman Winner', draft: '2024 NFL Draft #1 Overall',
    era: '2022 Heisman Season (52 Tot TD)',
    stats: [['Pass Yards', '4,537', '3rd'], ['Touchdowns', '42', '1st'], ['INT', '5', '—']],
    accolades: '2022 Heisman · Maxwell · Walter Camp · AP POY', titles: 'Pac-12 OPOY',
    career: '10,082 Pass Yds · 93 Pass TD · 27 Rush TD',
  },
  {
    name: 'Baker Mayfield (OU)', jersey: '6', pos: 'QB', abbr: 'OU', height: `6' 1"`, weight: '215 lbs',
    college: 'Oklahoma / Texas Tech', exp: '2017 Heisman Winner', draft: '2018 NFL Draft #1 Overall',
    era: '2017 Heisman (198.9 RTG)',
    stats: [['Pass Yards', '4,627', '2nd'], ['Touchdowns', '43', '2nd'], ['INT', '6', '—']],
    accolades: '2017 Heisman · Maxwell · Davey O’Brien · Walk-On Legend', titles: '3× Big 12 Champ',
    career: '14,607 Pass Yds · 131 Pass TD · 30 INT',
  },
  {
    name: 'Kyler Murray (OU)', jersey: '1', pos: 'QB', abbr: 'OU', height: `5' 10"`, weight: '207 lbs',
    college: 'Oklahoma / Texas A&M', exp: '2018 Heisman Winner', draft: '2019 NFL Draft #1 Overall',
    era: '2018 Heisman (54 Tot TD)',
    stats: [['Pass Yards', '4,361', '3rd'], ['Touchdowns', '42', '2nd'], ['INT', '7', '—']],
    accolades: '2018 Heisman · Davey O’Brien · 1,001 Rush Yds & 12 Rush TD', titles: 'Big 12 Champ · CFP',
    career: '5,406 Pass Yds · 1,478 Rush Yds · 63 Tot TD',
  },
  {
    name: 'Johnny Manziel', jersey: '2', pos: 'QB', abbr: 'TA&M', height: `6' 0"`, weight: '210 lbs',
    college: 'Texas A&M', exp: '2012 Heisman · 1st Freshman', draft: '2014 NFL Draft Rd 1 · Pick 22',
    era: '2012 Freshman Heisman (5,116 Tot)',
    stats: [['Pass Yards', '3,706', '—'], ['Touchdowns', '26', '—'], ['INT', '9', '—']],
    accolades: '2012 Heisman (1st Freshman Ever) · 1,410 Rush Yds & 21 TD', titles: 'Cotton Bowl Champ',
    career: '7,820 Pass Yds · 2,169 Rush Yds · 93 Tot TD',
  },
  {
    name: 'Marcus Mariota (ORE)', jersey: '8', pos: 'QB', abbr: 'ORE', height: `6' 4"`, weight: '222 lbs',
    college: 'Oregon', exp: '2014 Heisman Winner', draft: '2015 NFL Draft Rd 1 · Pick 2',
    era: '2014 Heisman (57 Tot TD · 4 INT)',
    stats: [['Pass Yards', '4,454', '3rd'], ['Touchdowns', '42', '1st'], ['INT', '4', '1st']],
    accolades: '2014 Heisman · Maxwell · Walter Camp · Rose Bowl MVP', titles: 'Pac-12 Champ · CFP Final',
    career: '10,796 Pass Yds · 105 Pass TD · 14 INT',
  },
  {
    name: 'Trevor Lawrence (CLEM)', jersey: '16', pos: 'QB', abbr: 'CLEM', height: `6' 6"`, weight: '220 lbs',
    college: 'Clemson', exp: '34–2 Starter · 2018–2020', draft: '2021 NFL Draft #1 Overall',
    era: '2018 Freshman Natty (15–0)',
    stats: [['Pass Yards', '3,665', '—'], ['Touchdowns', '36', '—'], ['INT', '8', '—']],
    accolades: '2020 Heisman Runner-Up · 3× ACC Champ · CFP Title MVP', titles: '2018 CFP National Champ (15–0)',
    career: '10,098 Pass Yds · 90 Pass TD · 17 INT',
  },
  {
    name: 'Peyton Manning (TENN)', jersey: '16', pos: 'QB', abbr: 'TENN', height: `6' 5"`, weight: '230 lbs',
    college: 'Tennessee', exp: '4 Seasons · 1994–1997', draft: '1998 NFL Draft #1 Overall',
    era: '1997 SEC Champion Senior Year',
    stats: [['Pass Yards', '3,819', '2nd'], ['Touchdowns', '36', '2nd'], ['INT', '11', '—']],
    accolades: 'Maxwell · Davey O’Brien · Consensus All-American', titles: '1997 SEC Champ',
    career: '11,201 Pass Yds · 89 Pass TD · 39–6 Record',
  },
  {
    name: 'Tua Tagovailoa (ALA)', jersey: '13', pos: 'QB', abbr: 'ALA', height: `6' 1"`, weight: '218 lbs',
    college: 'Alabama', exp: '2nd & 26 Legend · 2017–2019', draft: '2020 NFL Draft Rd 1 · Pick 5',
    era: '2018 Maxwell Peak (43 TD · 6 INT)',
    stats: [['Pass Yards', '3,966', '—'], ['Touchdowns', '43', '2nd'], ['INT', '6', '—']],
    accolades: 'Maxwell · Walter Camp · 2018 Heisman Runner-Up', titles: '2017 CFP National Champ',
    career: '7,442 Pass Yds · 87 Pass TD · 11 INT',
  },
  {
    name: 'Bryce Young (ALA)', jersey: '9', pos: 'QB', abbr: 'ALA', height: `5' 10"`, weight: '204 lbs',
    college: 'Alabama', exp: '2021 Heisman Winner', draft: '2023 NFL Draft #1 Overall',
    era: '2021 Heisman (4,872 Yds · 47 TD)',
    stats: [['Pass Yards', '4,872', '2nd'], ['Touchdowns', '47', '2nd'], ['INT', '7', '—']],
    accolades: '2021 Heisman · Maxwell · Davey O’Brien · AP POY', titles: '2021 SEC Champ · CFP Final',
    career: '8,356 Pass Yds · 80 Pass TD · 12 INT',
  },
  {
    name: 'C.J. Stroud (OSU)', jersey: '7', pos: 'QB', abbr: 'OSU', height: `6' 3"`, weight: '218 lbs',
    college: 'Ohio State', exp: '2× Heisman Finalist · 2021–2022', draft: '2023 NFL Draft Rd 1 · Pick 2',
    era: '2021 Peak (4,435 Yds · 44 TD)',
    stats: [['Pass Yards', '4,435', '4th'], ['Touchdowns', '44', '3rd'], ['INT', '6', '—']],
    accolades: '2× Big Ten OPOY · Rose Bowl Record 573 Yds & 6 TD', titles: 'Rose Bowl MVP',
    career: '8,123 Pass Yds · 85 Pass TD · 12 INT',
  },
  {
    name: 'Deshaun Watson (CLEM)', jersey: '4', pos: 'QB', abbr: 'CLEM', height: `6' 2"`, weight: '220 lbs',
    college: 'Clemson', exp: '2× Heisman Finalist · 2014–2016', draft: '2017 NFL Draft Rd 1 · Pick 12',
    era: '2016 Natty Season (4,593 Yds · 41 TD)',
    stats: [['Pass Yards', '4,593', '3rd'], ['Touchdowns', '41', '3rd'], ['INT', '17', '—']],
    accolades: '2× Davey O’Brien · 2× Manning Award · 2016 CFP MVP', titles: '2016 CFP National Champ',
    career: '10,168 Pass Yds · 1,934 Rush Yds · 116 Tot TD',
  },
  {
    name: 'Jalen Hurts (OU / ALA)', jersey: '1', pos: 'QB', abbr: 'OU', height: `6' 1"`, weight: '222 lbs',
    college: 'Oklahoma / Alabama', exp: '2019 Heisman Runner-Up', draft: '2020 NFL Draft Rd 2 · Pick 53',
    era: '2019 OU Peak (5,149 Tot · 52 TD)',
    stats: [['Pass Yards', '3,851', '—'], ['Touchdowns', '32', '—'], ['INT', '8', '—']],
    accolades: '2016 SEC OPOY · 2019 Heisman Runner-Up · 1,298 Rush Yds', titles: '2017 CFP Champ · Big 12 Champ',
    career: '9,477 Pass Yds · 3,274 Rush Yds · 123 Tot TD',
  },
  {
    name: 'Andrew Luck (STAN)', jersey: '12', pos: 'QB', abbr: 'STAN', height: `6' 4"`, weight: '235 lbs',
    college: 'Stanford', exp: '2× Heisman Runner-Up · 2009–2011', draft: '2012 NFL Draft #1 Overall',
    era: '2011 Maxwell Peak (3,517 Yds · 37 TD)',
    stats: [['Pass Yards', '3,517', '—'], ['Touchdowns', '37', '4th'], ['INT', '10', '—']],
    accolades: 'Maxwell · Walter Camp · 2× Pac-12 OPOY', titles: '2011 Orange Bowl MVP',
    career: '9,430 Pass Yds · 82 Pass TD · 22 INT',
  },
  {
    name: 'Robert Griffin III (BAY)', jersey: '10', pos: 'QB', abbr: 'BAY', height: `6' 2"`, weight: '223 lbs',
    college: 'Baylor', exp: '2011 Heisman Winner', draft: '2012 NFL Draft Rd 1 · Pick 2',
    era: '2011 Heisman (4,293 Yds · 47 Tot TD)',
    stats: [['Pass Yards', '4,293', '4th'], ['Touchdowns', '37', '4th'], ['INT', '6', '—']],
    accolades: '2011 Heisman · Davey O’Brien · Manning Award', titles: 'Alamo Bowl Champ',
    career: '10,366 Pass Yds · 2,254 Rush Yds · 111 Tot TD',
  },
  {
    name: 'Jameis Winston (FSU)', jersey: '5', pos: 'QB', abbr: 'FSU', height: `6' 4"`, weight: '231 lbs',
    college: 'Florida State', exp: '2013 Heisman · 26–1 Record', draft: '2015 NFL Draft #1 Overall',
    era: '2013 Freshman Heisman (14–0 Natty)',
    stats: [['Pass Yards', '4,057', '5th'], ['Touchdowns', '40', '2nd'], ['INT', '10', '—']],
    accolades: '2013 Heisman · Davey O’Brien · Walter Camp · ACC POY', titles: '2013 BCS National Champ (14–0)',
    career: '7,964 Pass Yds · 65 Pass TD · 26–1 Record',
  },

  // ---- CFB RUNNING BACKS ----
  {
    name: 'Barry Sanders (OKST)', jersey: '21', pos: 'RB', abbr: 'OKST', height: `5' 8"`, weight: '200 lbs',
    college: 'Oklahoma State', exp: '1988 Heisman · Greatest CFB Year', draft: '1989 NFL Draft Rd 1 · Pick 3',
    era: '1988 Heisman (2,628 Yds · 37 TD)',
    stats: [['Rushing Attempts', '344', '1st'], ['Rush Yards', '2,628', '1st'], ['Rushing Touchdowns', '37', '1st'], ['YDS/RA', '7.6', '1st']],
    accolades: '1988 Heisman · Maxwell · 34 NCAA Records in One Season', titles: 'NCAA Single-Season Rush Record',
    career: '3,797 Rush Yds · 53 Rush TD (3 Seasons)',
  },
  {
    name: 'Ashton Jeanty (BOIS)', jersey: '2', pos: 'RB', abbr: 'BOIS', height: `5' 9"`, weight: '215 lbs',
    college: 'Boise State', exp: '2024 Maxwell & Doak Walker', draft: '2025 NFL Draft Rd 1 · Pick 6',
    era: '2024 Historic 2,601-Yard Season',
    stats: [['Rushing Attempts', '374', '1st'], ['Rush Yards', '2,601', '1st'], ['Rushing Touchdowns', '29', '1st'], ['YDS/RA', '7.0', '1st']],
    accolades: 'Maxwell · Doak Walker · 2024 Heisman Runner-Up', titles: '2× MWC Champ · CFP',
    career: '4,769 Rush Yds · 50 Rush TD',
  },
  {
    name: 'Derrick Henry (ALA)', jersey: '2', pos: 'RB', abbr: 'ALA', height: `6' 3"`, weight: '242 lbs',
    college: 'Alabama', exp: '2015 Heisman Winner', draft: '2016 NFL Draft Rd 2 · Pick 45',
    era: '2015 Heisman (2,219 Yds · 28 TD)',
    stats: [['Rushing Attempts', '395', '1st'], ['Rush Yards', '2,219', '1st'], ['Rushing Touchdowns', '28', '1st'], ['YDS/RA', '5.6', '—']],
    accolades: '2015 Heisman · Maxwell · Doak Walker · Walter Camp', titles: '2015 CFP National Champ',
    career: '3,591 Rush Yds · 42 Rush TD',
  },
  {
    name: 'Reggie Bush (USC)', jersey: '5', pos: 'RB', abbr: 'USC', height: `6' 0"`, weight: '200 lbs',
    college: 'USC', exp: '2005 Heisman Winner', draft: '2006 NFL Draft Rd 1 · Pick 2',
    era: '2005 Electric Peak (8.7 YPC)',
    stats: [['Rushing Attempts', '200', '—'], ['Rush Yards', '1,740', '—'], ['Rushing Touchdowns', '16', '—'], ['YDS/RA', '8.7', '1st']],
    accolades: '2005 Heisman · Doak Walker · Walter Camp · 2,890 AP Yds', titles: '2004 BCS National Champ',
    career: '3,169 Rush Yds · 6,551 All-Purpose Yds · 42 TD',
  },
  {
    name: 'Herschel Walker', jersey: '34', pos: 'RB', abbr: 'UGA', height: `6' 1"`, weight: '222 lbs',
    college: 'Georgia', exp: '1982 Heisman · 3× All-American', draft: '1985 NFL Draft Rd 5',
    era: '1981 Peak (1,891 Yds · 18 TD)',
    stats: [['Rushing Attempts', '385', '1st'], ['Rush Yards', '1,891', '1st'], ['Rushing Touchdowns', '18', '1st'], ['YDS/RA', '4.9', '—']],
    accolades: '1982 Heisman · Maxwell · 3× Consensus All-American', titles: '1980 National Champ',
    career: '5,259 Rush Yds · 49 Rush TD (3 Seasons)',
  },
  {
    name: 'Bo Jackson (AUB)', jersey: '34', pos: 'RB', abbr: 'AUB', height: `6' 1"`, weight: '227 lbs',
    college: 'Auburn', exp: '1985 Heisman Winner', draft: '1986 NFL Draft #1 Overall',
    era: '1985 Heisman (1,786 Yds · 6.4 YPC)',
    stats: [['Rushing Attempts', '278', '—'], ['Rush Yards', '1,786', '2nd'], ['Rushing Touchdowns', '17', '2nd'], ['YDS/RA', '6.4', '1st']],
    accolades: '1985 Heisman · Walter Camp · 2× Consensus All-American', titles: '1983 SEC Champ',
    career: '4,303 Rush Yds · 6.6 YPC · 43 Rush TD',
  },
  {
    name: 'Christian McCaffrey (STAN)', jersey: '5', pos: 'RB', abbr: 'STAN', height: `6' 0"`, weight: '202 lbs',
    college: 'Stanford', exp: '2015 All-Purpose Record', draft: '2017 NFL Draft Rd 1 · Pick 8',
    era: '2015 AP POY (3,864 All-Purpose Yds)',
    stats: [['Rushing Attempts', '337', '—'], ['Rush Yards', '2,019', '2nd'], ['Rushing Touchdowns', '8', '—'], ['YDS/RA', '6.0', '—']],
    accolades: 'AP POY · Paul Hornung · 2015 Heisman Runner-Up', titles: '2015 Pac-12 & Rose Bowl Champ',
    career: '3,922 Rush Yds · 6,987 All-Purpose Yds',
  },
  {
    name: 'Ricky Williams (TEX)', jersey: '34', pos: 'RB', abbr: 'TEX', height: `5' 10"`, weight: '226 lbs',
    college: 'Texas', exp: '1998 Heisman Winner', draft: '1999 NFL Draft Rd 1 · Pick 5',
    era: '1998 Heisman (2,124 Yds · 27 TD)',
    stats: [['Rushing Attempts', '361', '1st'], ['Rush Yards', '2,124', '1st'], ['Rushing Touchdowns', '27', '1st'], ['YDS/RA', '5.9', '—']],
    accolades: '1998 Heisman · 2× Doak Walker · Maxwell', titles: 'Former NCAA All-Time Rush Leader',
    career: '6,279 Rush Yds · 72 Rush TD',
  },
  {
    name: 'Jonathan Taylor (WIS)', jersey: '23', pos: 'RB', abbr: 'WIS', height: `5' 11"`, weight: '221 lbs',
    college: 'Wisconsin', exp: '2× Doak Walker Winner', draft: '2020 NFL Draft Rd 2 · Pick 41',
    era: '2018 Peak (2,194 Rush Yds)',
    stats: [['Rushing Attempts', '307', '1st'], ['Rush Yards', '2,194', '1st'], ['Rushing Touchdowns', '16', '—'], ['YDS/RA', '7.1', '1st']],
    accolades: '2× Doak Walker · 2× Unanimous All-American', titles: '6,174 Yds in Just 3 Seasons',
    career: '6,174 Rush Yds · 6.7 YPC · 50 Rush TD',
  },
  {
    name: 'Adrian Peterson (OU)', jersey: '28', pos: 'RB', abbr: 'OU', height: `6' 1"`, weight: '217 lbs',
    college: 'Oklahoma', exp: '2004 Freshman Record · Heisman #2', draft: '2007 NFL Draft Rd 1 · Pick 7',
    era: '2004 Freshman Peak (1,925 Rush Yds)',
    stats: [['Rushing Attempts', '339', '1st'], ['Rush Yards', '1,925', '3rd'], ['Rushing Touchdowns', '15', '—'], ['YDS/RA', '5.7', '—']],
    accolades: '1st Freshman Heisman Runner-Up · Unanimous All-American', titles: '2× Big 12 Champ',
    career: '4,045 Rush Yds · 41 Rush TD',
  },
  {
    name: 'Saquon Barkley (PSU)', jersey: '26', pos: 'RB', abbr: 'PSU', height: `6' 0"`, weight: '233 lbs',
    college: 'Penn State', exp: '2× Big Ten OPOY · 2015–2017', draft: '2018 NFL Draft Rd 1 · Pick 2',
    era: '2016 Big Ten Champ Peak (1,496 Yds)',
    stats: [['Rushing Attempts', '272', '—'], ['Rush Yards', '1,496', '—'], ['Rushing Touchdowns', '18', '—'], ['YDS/RA', '5.5', '—']],
    accolades: '2× Big Ten OPOY · Paul Hornung · Consensus All-American', titles: '2016 Big Ten Champ · Fiesta Bowl',
    career: '3,843 Rush Yds · 1,195 Rec Yds · 53 Tot TD',
  },
  {
    name: 'Bijan Robinson (TEX)', jersey: '5', pos: 'RB', abbr: 'TEX', height: `6' 0"`, weight: '220 lbs',
    college: 'Texas', exp: '2022 Doak Walker Winner', draft: '2023 NFL Draft Rd 1 · Pick 8',
    era: '2022 Doak Walker (1,580 Yds · 18 TD)',
    stats: [['Rushing Attempts', '258', '—'], ['Rush Yards', '1,580', '5th'], ['Rushing Touchdowns', '18', '4th'], ['YDS/RA', '6.1', '—']],
    accolades: '2022 Doak Walker · Unanimous All-American', titles: 'Texas Top-4 All-Time Rusher',
    career: '3,410 Rush Yds · 6.3 YPC · 41 Tot TD',
  },
  {
    name: 'Ezekiel Elliott (OSU)', jersey: '15', pos: 'RB', abbr: 'OSU', height: `6' 0"`, weight: '225 lbs',
    college: 'Ohio State', exp: '2014 CFP Title MVP', draft: '2016 NFL Draft Rd 1 · Pick 4',
    era: '2014 Natty Run (1,878 Yds · 18 TD)',
    stats: [['Rushing Attempts', '273', '—'], ['Rush Yards', '1,878', '3rd'], ['Rushing Touchdowns', '18', '—'], ['YDS/RA', '6.9', '2nd']],
    accolades: '2015 Big Ten OPOY · Sugar Bowl & CFP Title MVP', titles: '2014 CFP National Champ',
    career: '3,961 Rush Yds · 6.7 YPC · 43 Rush TD',
  },
  {
    name: 'Jeremiyah Love (ND)', jersey: '4', pos: 'RB', abbr: 'ND', height: `6' 0"`, weight: '214 lbs',
    college: 'Notre Dame', exp: '2025 Doak Walker · CFP Star', draft: '2026 NFL Draft Rd 1',
    era: '2024–25 Notre Dame Breakaway Peak',
    stats: [['Rushing Attempts', '199', '—'], ['Rush Yards', '1,372', '—'], ['Rushing Touchdowns', '18', '3rd'], ['YDS/RA', '6.9', '1st']],
    accolades: 'Doak Walker · Consensus All-American · 98-Yd CFP TD Run', titles: '2024 CFP National Finalist',
    career: '2,882 Rush Yds · 6.6 YPC · 36 Rush TD',
  },
  {
    name: 'Darren McFadden (ARK)', jersey: '5', pos: 'RB', abbr: 'ARK', height: `6' 2"`, weight: '215 lbs',
    college: 'Arkansas', exp: '2× Doak Walker · 2× Heisman #2', draft: '2008 NFL Draft Rd 1 · Pick 4',
    era: '2007 Peak (1,830 Rush Yds · 16 TD)',
    stats: [['Rushing Attempts', '325', '—'], ['Rush Yards', '1,830', '2nd'], ['Rushing Touchdowns', '16', '—'], ['YDS/RA', '5.6', '—']],
    accolades: '2× Doak Walker · Walter Camp · 2× Heisman Runner-Up', titles: '2006 SEC West Champ',
    career: '4,590 Rush Yds · 41 Rush TD · 7 Pass TD',
  },

  // ---- CFB WIDE RECEIVERS & TIGHT ENDS ----
  {
    name: 'DeVonta Smith (ALA)', jersey: '6', pos: 'WR', abbr: 'ALA', height: `6' 1"`, weight: '175 lbs',
    college: 'Alabama', exp: '2020 Heisman Winner (WR)', draft: '2021 NFL Draft Rd 1 · Pick 10',
    era: '2020 Heisman (1,856 Yds · 23 TD)',
    stats: [['Receptions', '117', '1st'], ['Rec. Yards', '1,856', '1st'], ['Receiving Touchdowns', '23', '1st'], ['YDS/R', '15.9', '—']],
    accolades: '2020 Heisman · Maxwell · Biletnikoff · Walter Camp', titles: '2× CFP National Champ',
    career: '235 Rec · 3,965 Yds · 46 Rec TD (SEC Record)',
  },
  {
    name: "Ja'Marr Chase (LSU)", jersey: '1', pos: 'WR', abbr: 'LSU', height: `6' 0"`, weight: '208 lbs',
    college: 'LSU', exp: '2019 Biletnikoff Winner', draft: '2021 NFL Draft Rd 1 · Pick 5',
    era: '2019 15–0 Natty (1,780 Yds · 20 TD)',
    stats: [['Receptions', '84', '—'], ['Rec. Yards', '1,780', '1st'], ['Receiving Touchdowns', '20', '1st'], ['YDS/R', '21.2', '1st']],
    accolades: '2019 Biletnikoff · Unanimous All-American', titles: '2019 CFP National Champ (15–0)',
    career: '107 Rec · 2,093 Yds · 23 Rec TD',
  },
  {
    name: 'Larry Fitzgerald (PITT)', jersey: '1', pos: 'WR', abbr: 'PITT', height: `6' 3"`, weight: '225 lbs',
    college: 'Pittsburgh', exp: '2003 Biletnikoff Winner', draft: '2004 NFL Draft Rd 1 · Pick 3',
    era: '2003 Sophomore Peak (22 Rec TD)',
    stats: [['Receptions', '92', '—'], ['Rec. Yards', '1,672', '1st'], ['Receiving Touchdowns', '22', '1st'], ['YDS/R', '18.2', '—']],
    accolades: '2003 Biletnikoff · Walter Camp · Heisman Runner-Up', titles: '18 Consecutive Games w/ TD',
    career: '161 Rec · 2,677 Yds · 34 Rec TD (2 Seasons)',
  },
  {
    name: 'Marvin Harrison Jr. (OSU)', jersey: '18', pos: 'WR', abbr: 'OSU', height: `6' 4"`, weight: '205 lbs',
    college: 'Ohio State', exp: '2023 Biletnikoff Winner', draft: '2024 NFL Draft Rd 1 · Pick 4',
    era: '2023 Biletnikoff (1,211 Yds · 14 TD)',
    stats: [['Receptions', '67', '—'], ['Rec. Yards', '1,211', '—'], ['Receiving Touchdowns', '14', '2nd'], ['YDS/R', '18.1', '—']],
    accolades: '2023 Biletnikoff · 2× Unanimous All-American · Big Ten OPOY', titles: '2023 Heisman Finalist',
    career: '155 Rec · 2,613 Yds · 31 Rec TD',
  },
  {
    name: 'Travis Hunter (COLO)', jersey: '12', pos: 'WR', abbr: 'COLO', height: `6' 1"`, weight: '185 lbs',
    college: 'Colorado', exp: '2024 Heisman (Two-Way Icon)', draft: '2025 NFL Draft Rd 1 · Pick 2',
    era: '2024 Heisman (WR + CB · 15 TD / 4 INT)',
    stats: [['Receptions', '96', '5th'], ['Rec. Yards', '1,258', '5th'], ['Receiving Touchdowns', '15', '2nd'], ['YDS/R', '13.1', '—']],
    accolades: '2024 Heisman · Biletnikoff · Bednarik · Walter Camp', titles: 'Only Player to Win Biletnikoff & Bednarik',
    career: '153 Rec · 1,979 Yds · 20 TD + 7 INT (CB)',
  },
  {
    name: 'Brock Bowers (UGA)', jersey: '19', pos: 'TE', abbr: 'UGA', height: `6' 4"`, weight: '240 lbs',
    college: 'Georgia', exp: 'Only 2× Mackey Winner Ever', draft: '2024 NFL Draft Rd 1 · Pick 13',
    era: '2022 Peak (942 Yds · 10 Tot TD)',
    stats: [['Receptions', '63', '—'], ['Rec. Yards', '942', '—'], ['Receiving Touchdowns', '7', '—'], ['YDS/R', '15.0', '—']],
    accolades: '2× John Mackey Award · 3× All-American', titles: '2× CFP National Champ',
    career: '175 Rec · 2,538 Yds · 31 Tot TD',
  },
  {
    name: 'Calvin Johnson (GT)', jersey: '21', pos: 'WR', abbr: 'GT', height: `6' 5"`, weight: '235 lbs',
    college: 'Georgia Tech', exp: '2006 Biletnikoff Winner', draft: '2007 NFL Draft Rd 1 · Pick 2',
    era: '2006 Biletnikoff (1,202 Yds · 15 TD)',
    stats: [['Receptions', '76', '—'], ['Rec. Yards', '1,202', '—'], ['Receiving Touchdowns', '15', '2nd'], ['YDS/R', '15.8', '—']],
    accolades: '2006 Biletnikoff · ACC POY · 2× First-Team All-American', titles: 'College Football Hall of Fame',
    career: '178 Rec · 2,927 Yds · 28 Rec TD',
  },
  {
    name: 'Justin Jefferson (LSU)', jersey: '2', pos: 'WR', abbr: 'LSU', height: `6' 1"`, weight: '202 lbs',
    college: 'LSU', exp: '2019 15–0 Natty · 111 Rec', draft: '2020 NFL Draft Rd 1 · Pick 22',
    era: '2019 Historic LSU (111 Rec · 18 TD)',
    stats: [['Receptions', '111', '1st'], ['Rec. Yards', '1,540', '3rd'], ['Receiving Touchdowns', '18', '2nd'], ['YDS/R', '13.9', '—']],
    accolades: '4 TDs in CFP Semifinal · 2nd-Team All-SEC', titles: '2019 CFP National Champ (15–0)',
    career: '165 Rec · 2,415 Yds · 24 Rec TD',
  },
  {
    name: 'CeeDee Lamb (OU)', jersey: '2', pos: 'WR', abbr: 'OU', height: `6' 2"`, weight: '198 lbs',
    college: 'Oklahoma', exp: '2019 Consensus All-American', draft: '2020 NFL Draft Rd 1 · Pick 17',
    era: '2019 Peak (1,327 Yds · 21.4 YPR)',
    stats: [['Receptions', '62', '—'], ['Rec. Yards', '1,327', '5th'], ['Receiving Touchdowns', '14', '5th'], ['YDS/R', '21.4', '2nd']],
    accolades: 'Consensus All-American · Biletnikoff Finalist', titles: '3× Big 12 Champ · 3× CFP',
    career: '173 Rec · 3,292 Yds · 32 Rec TD',
  },
  {
    name: 'Amari Cooper (ALA)', jersey: '9', pos: 'WR', abbr: 'ALA', height: `6' 1"`, weight: '211 lbs',
    college: 'Alabama', exp: '2014 Biletnikoff · Heisman #3', draft: '2015 NFL Draft Rd 1 · Pick 4',
    era: '2014 Biletnikoff (124 Rec · 1,727 Yds)',
    stats: [['Receptions', '124', '1st'], ['Rec. Yards', '1,727', '2nd'], ['Receiving Touchdowns', '16', '2nd'], ['YDS/R', '13.9', '—']],
    accolades: '2014 Biletnikoff · SEC OPOY · Unanimous All-American', titles: '2012 BCS National Champ',
    career: '228 Rec · 3,463 Yds · 31 Rec TD',
  },
  {
    name: 'Michael Crabtree (TTU)', jersey: '5', pos: 'WR', abbr: 'TTU', height: `6' 1"`, weight: '215 lbs',
    college: 'Texas Tech', exp: '2× Biletnikoff Winner', draft: '2009 NFL Draft Rd 1 · Pick 10',
    era: '2007 Freshman Record (1,962 Yds · 22 TD)',
    stats: [['Receptions', '134', '1st'], ['Rec. Yards', '1,962', '1st'], ['Receiving Touchdowns', '22', '1st'], ['YDS/R', '14.6', '—']],
    accolades: '2× Biletnikoff · 2× Unanimous All-American · Iconic UT Catch', titles: 'College Football Hall of Fame',
    career: '231 Rec · 3,127 Yds · 41 Rec TD (2 Seasons)',
  },
  {
    name: 'Kyle Pitts (FLA)', jersey: '84', pos: 'TE', abbr: 'FLA', height: `6' 6"`, weight: '245 lbs',
    college: 'Florida', exp: '2020 Mackey Award · #4 Pick', draft: '2021 NFL Draft Rd 1 · Pick 4',
    era: '2020 Unanimous AA (12 TD in 8 G)',
    stats: [['Receptions', '43', '—'], ['Rec. Yards', '770', '—'], ['Receiving Touchdowns', '12', '—'], ['YDS/R', '17.9', '—']],
    accolades: '2020 John Mackey Award · Unanimous All-American · Highest Drafted TE', titles: '2020 SEC East Champ',
    career: '100 Rec · 1,492 Yds · 18 Rec TD',
  },

  // ---- CFB DEFENSE ----
  {
    name: 'Ndamukong Suh (NEB)', jersey: '93', pos: 'DT', abbr: 'NEB', height: `6' 4"`, weight: '300 lbs',
    college: 'Nebraska', exp: '2009 AP Player of the Year', draft: '2010 NFL Draft Rd 1 · Pick 2',
    era: '2009 Dominant DT Peak (12 SCK · 20.5 TFL)',
    stats: [['SOLO', '52', '—'], ['Sacks', '12.0', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '1', '—']],
    accolades: 'AP POY · Nagurski · Outland · Bednarik · Lombardi', titles: '2009 Heisman Finalist (DT)',
    career: '215 Tackles · 24.0 Sacks · 49.5 TFL · 4 INT',
  },
  {
    name: 'Charles Woodson (MICH)', jersey: '2', pos: 'CB', abbr: 'MICH', height: `6' 1"`, weight: '200 lbs',
    college: 'Michigan', exp: '1997 Heisman Winner (CB)', draft: '1998 NFL Draft Rd 1 · Pick 4',
    era: '1997 Heisman & Undefeated Natty',
    stats: [['SOLO', '34', '—'], ['Sacks', '1.0', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '7', '2nd']],
    accolades: '1997 Heisman · Nagurski · Bednarik · Thorpe', titles: '1997 National Champ (12–0)',
    career: '16 INT · 30 PD · 3 Rec TD · 1 PR TD',
  },
  {
    name: 'Chase Young (OSU)', jersey: '2', pos: 'DE', abbr: 'OSU', height: `6' 5"`, weight: '265 lbs',
    college: 'Ohio State', exp: '2019 Bednarik & Nagurski', draft: '2020 NFL Draft Rd 1 · Pick 2',
    era: '2019 Heisman Finalist (16.5 Sacks)',
    stats: [['SOLO', '32', '—'], ['Sacks', '16.5', '1st'], ['Forced Fumbles', '6', '1st'], ['Interceptions', '0', '—']],
    accolades: 'Nagurski · Bednarik · Ted Hendricks · Big Ten DPOY', titles: '3× Big Ten Champ · CFP',
    career: '30.5 Sacks · 40.5 TFL · 9 FF',
  },
  {
    name: 'Will Anderson Jr. (ALA)', jersey: '31', pos: 'LB', abbr: 'ALA', height: `6' 4"`, weight: '243 lbs',
    college: 'Alabama', exp: '2× Bronko Nagurski Winner', draft: '2023 NFL Draft Rd 1 · Pick 3',
    era: '2021 Peak (17.5 Sacks · 31 TFL)',
    stats: [['SOLO', '56', '—'], ['Sacks', '17.5', '1st'], ['Forced Fumbles', '0', '—'], ['Interceptions', '0', '—']],
    accolades: '2× Nagurski · Bednarik · Lombardi · 2× SEC DPOY', titles: '2020 CFP National Champ',
    career: '204 Tackles · 34.5 Sacks · 58.5 TFL',
  },
  {
    name: 'Aaron Donald (PITT)', jersey: '97', pos: 'DT', abbr: 'PITT', height: `6' 1"`, weight: '285 lbs',
    college: 'Pittsburgh', exp: '2013 Defensive Awards Sweep', draft: '2014 NFL Draft Rd 1 · Pick 13',
    era: '2013 Sweep (28.5 TFL · 11 Sacks)',
    stats: [['SOLO', '43', '—'], ['Sacks', '11.0', '—'], ['Forced Fumbles', '4', '—'], ['Interceptions', '0', '—']],
    accolades: 'Nagurski · Outland · Bednarik · Lombardi · ACC DPOY', titles: 'Unanimous All-American',
    career: '181 Tackles · 29.5 Sacks · 66.0 TFL',
  },
  {
    name: 'Sean Taylor (MIA)', jersey: '26', pos: 'S', abbr: 'MIA', height: `6' 2"`, weight: '231 lbs',
    college: 'Miami', exp: '2003 Unanimous All-American', draft: '2004 NFL Draft Rd 1 · Pick 5',
    era: '2003 Peak (10 INT · 3 Def TD)',
    stats: [['SOLO', '54', '—'], ['Sacks', '0', '—'], ['Forced Fumbles', '2', '—'], ['Interceptions', '10', '1st']],
    accolades: 'Big East DPOY · Unanimous All-American · Thorpe Finalist', titles: '2001 BCS National Champ',
    career: '188 Tackles · 14 INT · 3 Def TD',
  },
  {
    name: 'Deion Sanders (FSU)', jersey: '2', pos: 'CB', abbr: 'FSU', height: `6' 1"`, weight: '195 lbs',
    college: 'Florida State', exp: '1988 Jim Thorpe Winner', draft: '1989 NFL Draft Rd 1 · Pick 5',
    era: '1988 Thorpe Award Peak (5 INT)',
    stats: [['SOLO', '32', '—'], ['Sacks', '0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '5', '—']],
    accolades: '1988 Jim Thorpe Award · 2× Unanimous All-American', titles: '14 Career INT · 3 PR TDs',
    career: '14 INT · 6 Career Return/Def TDs',
  },
  {
    name: 'Caleb Downs (OSU / ALA)', jersey: '2', pos: 'S', abbr: 'OSU', height: `6' 0"`, weight: '205 lbs',
    college: 'Ohio State / Alabama', exp: '2× Unanimous All-American · 2024 Natty', draft: '2026 NFL Draft Rd 1',
    era: '2024 CFP Natty & Big Ten DBO Peak',
    stats: [['SOLO', '49', '—'], ['Sacks', '0.5', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '2', '—']],
    accolades: '2× Unanimous All-American · Thorpe & Nagurski Finalist', titles: '2024 CFP National Champ',
    career: '250+ Tackles · 6+ INT · PR TD',
  },
  {
    name: 'Ed Reed (MIA)', jersey: '20', pos: 'S', abbr: 'MIA', height: `5' 11"`, weight: '200 lbs',
    college: 'Miami', exp: '2001 Unanimous AA · 21 Career INT', draft: '2002 NFL Draft Rd 1 · Pick 24',
    era: '2001 Natty Peak (9 INT · 3 Def TD)',
    stats: [['SOLO', '33', '—'], ['Sacks', '0', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '9', '1st']],
    accolades: '2× Consensus All-American · Big East DPOY · Miami INT Record', titles: '2001 BCS National Champ (12–0)',
    career: '288 Tackles · 21 INT · 5 Career Def TDs',
  },
  {
    name: 'Ray Lewis (MIA)', jersey: '52', pos: 'LB', abbr: 'MIA', height: `6' 1"`, weight: '235 lbs',
    college: 'Miami', exp: '2× First-Team All-American', draft: '1996 NFL Draft Rd 1 · Pick 26',
    era: '1995 Peak (160 Tackles · Butkus #2)',
    stats: [['SOLO', '95', '1st'], ['Sacks', '2.0', '—'], ['Forced Fumbles', '2', '—'], ['Interceptions', '2', '—']],
    accolades: '2× First-Team All-American · 1995 Butkus Runner-Up', titles: 'Miami 160-Tackle Season',
    career: '388 Tackles · 4.5 Sacks · 4 INT (3 Seasons)',
  },
  {
    name: 'Tyrann Mathieu (LSU)', jersey: '7', pos: 'S', abbr: 'LSU', height: `5' 9"`, weight: '185 lbs',
    college: 'LSU', exp: '2011 Bednarik & Heisman Finalist', draft: '2013 NFL Draft Rd 3 · Pick 69',
    era: '2011 Honey Badger Peak (6 FF · 4 TD)',
    stats: [['SOLO', '59', '—'], ['Sacks', '1.5', '—'], ['Forced Fumbles', '6', '1st'], ['Interceptions', '2', '—']],
    accolades: '2011 Chuck Bednarik Award · SEC DPOY · Heisman Finalist', titles: '2011 SEC Champ',
    career: '133 Tackles · 11 FF · 4 INT · 4 Return/Def TD',
  },
  {
    name: 'Patrick Peterson (LSU)', jersey: '7', pos: 'CB', abbr: 'LSU', height: `6' 1"`, weight: '219 lbs',
    college: 'LSU', exp: '2010 Thorpe & Bednarik Winner', draft: '2011 NFL Draft Rd 1 · Pick 5',
    era: '2010 Thorpe & Bednarik Sweep',
    stats: [['SOLO', '29', '—'], ['Sacks', '0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '4', '—']],
    accolades: '2010 Jim Thorpe · Chuck Bednarik · SEC DPOY · Unanimous AA', titles: 'Cotton Bowl Champ',
    career: '135 Tackles · 7 INT · 2 PR TDs',
  },
  {
    name: 'Aidan Hutchinson (MICH)', jersey: '97', pos: 'DE', abbr: 'MICH', height: `6' 6"`, weight: '265 lbs',
    college: 'Michigan', exp: '2021 Heisman Runner-Up', draft: '2022 NFL Draft Rd 1 · Pick 2',
    era: '2021 Heisman #2 (14.0 Sacks · 16.5 TFL)',
    stats: [['SOLO', '36', '—'], ['Sacks', '14.0', '3rd'], ['Forced Fumbles', '2', '—'], ['Interceptions', '0', '—']],
    accolades: 'Lombardi · Ted Hendricks · Lott IMPACT · Big Ten DPOY', titles: '2021 Big Ten Champ · CFP',
    career: '156 Tackles · 18.5 Sacks · 27.5 TFL',
  },
  {
    name: 'Myles Garrett (TA&M)', jersey: '15', pos: 'DE', abbr: 'TA&M', height: `6' 4"`, weight: '272 lbs',
    college: 'Texas A&M', exp: '2× All-American · #1 Overall Pick', draft: '2017 NFL Draft #1 Overall',
    era: '2015 Peak (12.5 Sacks · 19.5 TFL · 5 FF)',
    stats: [['SOLO', '37', '—'], ['Sacks', '12.5', '2nd'], ['Forced Fumbles', '5', '2nd'], ['Interceptions', '1', '—']],
    accolades: '2016 Unanimous All-American · SEC Sack Leader', titles: '32.5 Sacks in 3 Seasons',
    career: '145 Tackles · 32.5 Sacks · 48.5 TFL · 7 FF',
  },
  {
    name: 'Micah Parsons (PSU)', jersey: '11', pos: 'LB', abbr: 'PSU', height: `6' 3"`, weight: '245 lbs',
    college: 'Penn State', exp: '2019 Consensus All-American', draft: '2021 NFL Draft Rd 1 · Pick 12',
    era: '2019 Cotton Bowl MVP (109 Tkl · 5 SCK)',
    stats: [['SOLO', '52', '—'], ['Sacks', '5.0', '—'], ['Forced Fumbles', '4', '3rd'], ['Interceptions', '0', '—']],
    accolades: 'Consensus All-American · Big Ten LB of the Year · Cotton Bowl MVP', titles: '2019 Cotton Bowl Champ',
    career: '191 Tackles · 6.5 Sacks · 18.0 TFL · 6 FF',
  },
  {
    name: 'Jalen Ramsey (FSU)', jersey: '8', pos: 'CB', abbr: 'FSU', height: `6' 1"`, weight: '209 lbs',
    college: 'Florida State', exp: '2015 Consensus All-American', draft: '2016 NFL Draft Rd 1 · Pick 5',
    era: '2014 Peak (79 Tkl · 3 Sacks · 2 INT)',
    stats: [['SOLO', '48', '—'], ['Sacks', '3.0', '—'], ['Forced Fumbles', '2', '—'], ['Interceptions', '2', '—']],
    accolades: 'Consensus All-American · 2× All-ACC', titles: '2013 BCS National Champ',
    career: '180 Tackles · 23 PD · 5.0 Sacks · 3 INT',
  },
  {
    name: 'Troy Polamalu (USC)', jersey: '43', pos: 'S', abbr: 'USC', height: `5' 10"`, weight: '215 lbs',
    college: 'USC', exp: '2× All-American · CFB HOF', draft: '2003 NFL Draft Rd 1 · Pick 16',
    era: '2001 Peak (118 Tackles · 3 INT · 2 TD)',
    stats: [['SOLO', '73', '—'], ['Sacks', '1.0', '—'], ['Forced Fumbles', '2', '—'], ['Interceptions', '3', '—']],
    accolades: '2002 Consensus All-American · Thorpe Finalist · CFB HOF', titles: '2003 Orange Bowl Champ',
    career: '278 Tackles · 29 TFL · 6 INT · 3 Def TD',
  },
  {
    name: 'Roquan Smith (UGA)', jersey: '3', pos: 'LB', abbr: 'UGA', height: `6' 1"`, weight: '236 lbs',
    college: 'Georgia', exp: '2017 Butkus Award Winner', draft: '2018 NFL Draft Rd 1 · Pick 8',
    era: '2017 Butkus Peak (137 Tkl · 6.5 SCK)',
    stats: [['SOLO', '85', '2nd'], ['Sacks', '6.5', '—'], ['Forced Fumbles', '1', '—'], ['Interceptions', '0', '—']],
    accolades: '2017 Butkus Award · SEC DPOY · Unanimous All-American', titles: '2017 SEC & Rose Bowl Champ',
    career: '252 Tackles · 14.0 TFL · 6.5 Sacks',
  },
  {
    name: 'Luke Kuechly (BC)', jersey: '40', pos: 'LB', abbr: 'BC', height: `6' 3"`, weight: '242 lbs',
    college: 'Boston College', exp: '2011 Nagurski, Butkus & Lombardi', draft: '2012 NFL Draft Rd 1 · Pick 9',
    era: '2011 Historic 191-Tackle Season',
    stats: [['SOLO', '102', '1st'], ['Sacks', '0', '—'], ['Forced Fumbles', '0', '—'], ['Interceptions', '3', '—']],
    accolades: 'Nagurski · Butkus · Lombardi · Lott IMPACT · 2× Consensus AA', titles: 'ACC Career Tackles Record (532)',
    career: '532 Tackles (3 Seasons) · 35.5 TFL · 7 INT',
  },
]

export const NFL_HISTORIC_COMPARE: HistoricCompareEntry[] = NFL_RAW.map(makeNfl)
export const CFB_HISTORIC_COMPARE: HistoricCompareEntry[] = CFB_RAW.map(makeCfb)

const ALL_BY_ID = new Map<string, HistoricCompareEntry>(
  [...NFL_HISTORIC_COMPARE, ...CFB_HISTORIC_COMPARE].map((e) => [e.id, e]),
)

export function isHistoricCompareId(id?: string): boolean {
  return Boolean(id && id.startsWith('hist:'))
}

export function getHistoricComparePool(league: LeagueId): HistoricCompareEntry[] {
  return league === 'cfb' ? CFB_HISTORIC_COMPARE : NFL_HISTORIC_COMPARE
}

export function findHistoricCompareById(id: string): HistoricCompareEntry | undefined {
  return ALL_BY_ID.get(id)
}

export function historicToPlayerProfile(
  entry: HistoricCompareEntry,
  headshot?: string,
  teamLogo?: string,
): PlayerProfile {
  const fallbackLogo =
    entry.league === 'cfb'
      ? toDarkLogoUrl(`https://a.espncdn.com/i/teamlogos/ncaa/500/${entry.teamId}.png`)
      : `https://a.espncdn.com/i/teamlogos/nfl/500/${entry.teamAbbr.toLowerCase()}.png`

  return {
    id: entry.id,
    name: entry.name,
    jersey: entry.jersey,
    position: entry.position,
    positionName: entry.positionName,
    headshot,
    team: {
      id: entry.teamId,
      name: entry.teamName,
      abbr: entry.teamAbbr,
      logo: teamLogo || fallbackLogo,
      color: entry.teamColor,
    },
    height: entry.height,
    weight: entry.weight,
    age: undefined,
    born: '',
    college: entry.college,
    experience: entry.experience,
    draft: entry.draft,
    status: 'Historic Legend',
    summaryTitle: entry.eraLabel,
    summary: entry.peakStats.map((s) => ({
      label: s.label,
      value: s.value,
      rank: s.rank ?? '',
    })),
  }
}
