import type { LeagueId } from '../../lib/league'
import { getCfbCityTheme } from './cfbCityThemes'

export type StickerKind =
  | 'golden-gate'
  | 'cable-car'
  | 'transamerica'
  | 'sourdough'
  | 'gold-rush'
  | 'fog-bay'
  | 'bbq-flame'
  | 'crown'
  | 'fountain'
  | 'jazz-sax'
  | 'niagara'
  | 'snowflake'
  | 'hot-wing'
  | 'liberty-bell'
  | 'pretzel'
  | 'space-needle'
  | 'coffee'
  | 'pine'
  | 'cheese'
  | 'lone-star'
  | 'cowboy-boot'
  | 'fleur-de-lis'
  | 'vegas-sign'
  | 'dice'
  | 'palm-tree'
  | 'sunburst'
  | 'wave'
  | 'liberty-torch'
  | 'pizza'
  | 'lighthouse'
  | 'lobster'
  | 'the-bean'
  | 'wind'
  | 'steering-wheel'
  | 'vinyl'
  | 'steel-bridge'
  | 'blue-crab'
  | 'mountain'
  | 'viking-horn'
  | 'peach'
  | 'anchor'
  | 'clapper'
  | 'bolt'
  | 'cactus'
  | 'rocket'
  | 'guitar'
  | 'checkered-flag'
  | 'capitol'
  | 'cherry-blossom'
  | 'stadium'
  | 'bell-tower'
  | 'corn'
  | 'trophy'
  | 'megaphone'
  | 'maple-leaf'

export interface StickerSpec {
  kind: StickerKind
  label: string
}

export interface CityTheme {
  city: string
  stampTop: string
  stampMain: string
  stickers: [StickerSpec, StickerSpec, StickerSpec, StickerSpec, StickerSpec]
}

const THEMES: Record<string, CityTheme> = {
  SF: {
    city: 'San Francisco, CA',
    stampTop: '415 · EST. 1946',
    stampMain: 'THE BAY',
    stickers: [
      { kind: 'golden-gate', label: 'Golden Gate Bridge' },
      { kind: 'cable-car', label: 'SF Cable Car' },
      { kind: 'transamerica', label: 'Transamerica Pyramid' },
      { kind: 'sourdough', label: 'SF Sourdough' },
      { kind: 'gold-rush', label: '49er Gold Rush' },
    ],
  },
  KC: {
    city: 'Kansas City, MO',
    stampTop: '816 · ARROWHEAD',
    stampMain: 'KC KINGDOM',
    stickers: [
      { kind: 'bbq-flame', label: 'KC Barbecue' },
      { kind: 'crown', label: 'KC Crown' },
      { kind: 'fountain', label: 'City of Fountains' },
      { kind: 'jazz-sax', label: '18th & Vine Jazz' },
      { kind: 'lone-star', label: 'Midwest Pride' },
    ],
  },
  BUF: {
    city: 'Buffalo, NY',
    stampTop: '716 · WESTERN NY',
    stampMain: 'BILLS MAFIA',
    stickers: [
      { kind: 'hot-wing', label: 'Buffalo Wings' },
      { kind: 'snowflake', label: 'Lake Effect Snow' },
      { kind: 'niagara', label: 'Niagara Falls' },
      { kind: 'wind', label: 'Lake Erie Wind' },
      { kind: 'pine', label: 'Upstate NY' },
    ],
  },
  PHI: {
    city: 'Philadelphia, PA',
    stampTop: '215 · PHILLY',
    stampMain: 'BROTHERLY LOVE',
    stickers: [
      { kind: 'liberty-bell', label: 'Liberty Bell' },
      { kind: 'pretzel', label: 'Philly Soft Pretzel' },
      { kind: 'bbq-flame', label: 'Philly Cheesesteak' },
      { kind: 'steel-bridge', label: 'Ben Franklin Bridge' },
      { kind: 'lone-star', label: 'Independence Hall' },
    ],
  },
  SEA: {
    city: 'Seattle, WA',
    stampTop: '206 · PNW',
    stampMain: 'EMERALD CITY',
    stickers: [
      { kind: 'space-needle', label: 'Space Needle' },
      { kind: 'coffee', label: 'Seattle Espresso' },
      { kind: 'pine', label: 'Pacific Northwest' },
      { kind: 'fog-bay', label: 'Puget Sound Mist' },
      { kind: 'mountain', label: 'Mount Rainier' },
    ],
  },
  GB: {
    city: 'Green Bay, WI',
    stampTop: '920 · LAMBEAU',
    stampMain: 'TITLETOWN',
    stickers: [
      { kind: 'cheese', label: 'Wisconsin Cheesehead' },
      { kind: 'snowflake', label: 'Frozen Tundra' },
      { kind: 'crown', label: 'Titletown USA' },
      { kind: 'pine', label: 'Northwoods' },
      { kind: 'coffee', label: 'Tailgate Cocoa' },
    ],
  },
  DAL: {
    city: 'Dallas, TX',
    stampTop: '214 · TEXAS',
    stampMain: 'BIG D',
    stickers: [
      { kind: 'lone-star', label: 'Lone Star State' },
      { kind: 'cowboy-boot', label: 'Texas Boots' },
      { kind: 'bbq-flame', label: 'Texas Brisket' },
      { kind: 'sunburst', label: 'Texas Sun' },
      { kind: 'cactus', label: 'Lone Star Desert' },
    ],
  },
  NO: {
    city: 'New Orleans, LA',
    stampTop: '504 · NOLA',
    stampMain: 'BIG EASY',
    stickers: [
      { kind: 'fleur-de-lis', label: 'Fleur-de-lis' },
      { kind: 'jazz-sax', label: 'French Quarter Jazz' },
      { kind: 'cable-car', label: 'St. Charles Streetcar' },
      { kind: 'coffee', label: 'Cafe & Beignets' },
      { kind: 'crown', label: 'Mardi Gras' },
    ],
  },
  LV: {
    city: 'Las Vegas, NV',
    stampTop: '702 · SIN CITY',
    stampMain: 'LAS VEGAS',
    stickers: [
      { kind: 'vegas-sign', label: 'Welcome to Vegas' },
      { kind: 'dice', label: 'Vegas Strip Dice' },
      { kind: 'cactus', label: 'Mojave Desert' },
      { kind: 'palm-tree', label: 'Strip Palms' },
      { kind: 'sunburst', label: 'Nevada Sun' },
    ],
  },
  MIA: {
    city: 'Miami, FL',
    stampTop: '305 · VICE',
    stampMain: 'MAGIC CITY',
    stickers: [
      { kind: 'palm-tree', label: 'South Beach Palms' },
      { kind: 'sunburst', label: 'Miami Art Deco Sun' },
      { kind: 'wave', label: 'Biscayne Bay' },
      { kind: 'coffee', label: 'Cafecito' },
      { kind: 'anchor', label: 'Port of Miami' },
    ],
  },
  NYG: {
    city: 'New York, NY',
    stampTop: '212 · NYC',
    stampMain: 'BIG BLUE',
    stickers: [
      { kind: 'liberty-torch', label: 'Lady Liberty' },
      { kind: 'pizza', label: 'NY Dollar Slice' },
      { kind: 'steel-bridge', label: 'Brooklyn Bridge' },
      { kind: 'pretzel', label: 'NYC Street Pretzel' },
      { kind: 'coffee', label: 'Bodega Coffee' },
    ],
  },
  NYJ: {
    city: 'New York, NY',
    stampTop: '718 · NYC',
    stampMain: 'GANG GREEN',
    stickers: [
      { kind: 'liberty-torch', label: 'Statue of Liberty' },
      { kind: 'pizza', label: 'NY Pizza Slice' },
      { kind: 'steel-bridge', label: 'Manhattan Bridge' },
      { kind: 'bolt', label: 'MetLife Lights' },
      { kind: 'coffee', label: 'NYC Coffee' },
    ],
  },
  NE: {
    city: 'Foxborough, MA',
    stampTop: '617 · NEW ENGLAND',
    stampMain: 'SIX STATES',
    stickers: [
      { kind: 'lighthouse', label: 'Cape Cod Lighthouse' },
      { kind: 'lobster', label: 'New England Lobster' },
      { kind: 'anchor', label: 'Boston Harbor' },
      { kind: 'snowflake', label: 'New England Winter' },
      { kind: 'pine', label: 'New England Pines' },
    ],
  },
  CHI: {
    city: 'Chicago, IL',
    stampTop: '312 · CHI-TOWN',
    stampMain: 'WINDY CITY',
    stickers: [
      { kind: 'the-bean', label: 'Cloud Gate (The Bean)' },
      { kind: 'pizza', label: 'Chicago Deep Dish' },
      { kind: 'wind', label: 'Windy City Gusts' },
      { kind: 'snowflake', label: 'Soldier Field Freeze' },
      { kind: 'lone-star', label: 'Chicago Flag Star' },
    ],
  },
  DET: {
    city: 'Detroit, MI',
    stampTop: '313 · DETROIT',
    stampMain: 'MOTOR CITY',
    stickers: [
      { kind: 'steering-wheel', label: 'Motor City' },
      { kind: 'vinyl', label: 'Motown Sound' },
      { kind: 'pizza', label: 'Detroit Square Slice' },
      { kind: 'steel-bridge', label: 'Ambassador Bridge' },
      { kind: 'bolt', label: 'Detroit Grit' },
    ],
  },
  PIT: {
    city: 'Pittsburgh, PA',
    stampTop: '412 · 3 RIVERS',
    stampMain: 'STEEL CITY',
    stickers: [
      { kind: 'steel-bridge', label: 'Roberto Clemente Bridge' },
      { kind: 'gold-rush', label: 'Black & Gold Steel' },
      { kind: 'wave', label: 'Three Rivers' },
      { kind: 'lone-star', label: 'Steelers Hypocycloid' },
      { kind: 'snowflake', label: 'AFC North Cold' },
    ],
  },
  BAL: {
    city: 'Baltimore, MD',
    stampTop: '410 · B-MORE',
    stampMain: 'CHARM CITY',
    stickers: [
      { kind: 'blue-crab', label: 'Maryland Blue Crab' },
      { kind: 'lighthouse', label: 'Chesapeake Bay' },
      { kind: 'anchor', label: 'Inner Harbor' },
      { kind: 'crown', label: 'Charm City' },
      { kind: 'wave', label: 'Patapsco River' },
    ],
  },
  DEN: {
    city: 'Denver, CO',
    stampTop: '303 · 5,280 FT',
    stampMain: 'MILE HIGH',
    stickers: [
      { kind: 'mountain', label: 'Rocky Mountains' },
      { kind: 'pine', label: 'Colorado Pines' },
      { kind: 'sunburst', label: '300 Days of Sun' },
      { kind: 'snowflake', label: 'Powder Days' },
      { kind: 'gold-rush', label: 'Colorado Gold' },
    ],
  },
  MIN: {
    city: 'Minneapolis, MN',
    stampTop: '612 · SKOL',
    stampMain: 'TWIN CITIES',
    stickers: [
      { kind: 'viking-horn', label: 'Gjallarhorn' },
      { kind: 'snowflake', label: 'Bold North' },
      { kind: 'pine', label: 'Land of 10,000 Lakes' },
      { kind: 'wave', label: 'Mississippi Headwaters' },
      { kind: 'lone-star', label: 'North Star State' },
    ],
  },
  ATL: {
    city: 'Atlanta, GA',
    stampTop: '404 · THE A',
    stampMain: 'ATLANTA',
    stickers: [
      { kind: 'peach', label: 'Georgia Peach' },
      { kind: 'vinyl', label: 'ATL Hip-Hop' },
      { kind: 'pine', label: 'City in a Forest' },
      { kind: 'sunburst', label: 'Southern Heat' },
      { kind: 'crown', label: 'Rise Up ATL' },
    ],
  },
  TB: {
    city: 'Tampa, FL',
    stampTop: '813 · TAMPA BAY',
    stampMain: 'CHIEFS OF BAY',
    stickers: [
      { kind: 'anchor', label: 'Gasparilla Pirate Ship' },
      { kind: 'palm-tree', label: 'Gulf Coast Palms' },
      { kind: 'sunburst', label: 'Sunshine State' },
      { kind: 'wave', label: 'Tampa Bay' },
      { kind: 'bolt', label: 'Champa Bay' },
    ],
  },
  LAR: {
    city: 'Los Angeles, CA',
    stampTop: '213 · SOCAL',
    stampMain: 'LA RAMS',
    stickers: [
      { kind: 'palm-tree', label: 'LA Palm Trees' },
      { kind: 'clapper', label: 'Hollywood Cinema' },
      { kind: 'sunburst', label: 'Golden Coast Sun' },
      { kind: 'wave', label: 'Pacific Surf' },
      { kind: 'lone-star', label: 'Walk of Fame' },
    ],
  },
  LAC: {
    city: 'Los Angeles, CA',
    stampTop: '310 · BOLT UP',
    stampMain: 'SOCAL',
    stickers: [
      { kind: 'bolt', label: 'Chargers Bolt' },
      { kind: 'palm-tree', label: 'SoCal Palms' },
      { kind: 'wave', label: 'California Surf' },
      { kind: 'sunburst', label: 'Pacific Sunset' },
      { kind: 'clapper', label: 'LA Lights' },
    ],
  },
  ARI: {
    city: 'Glendale, AZ',
    stampTop: '602 · ARIZONA',
    stampMain: 'THE VALLEY',
    stickers: [
      { kind: 'cactus', label: 'Saguaro Cactus' },
      { kind: 'sunburst', label: 'Valley of the Sun' },
      { kind: 'mountain', label: 'Camelback Mountain' },
      { kind: 'lone-star', label: 'Copper State' },
      { kind: 'bbq-flame', label: 'Desert Heat' },
    ],
  },
  HOU: {
    city: 'Houston, TX',
    stampTop: '713 · H-TOWN',
    stampMain: 'SPACE CITY',
    stickers: [
      { kind: 'rocket', label: 'Johnson Space Center' },
      { kind: 'lone-star', label: 'Texas Star' },
      { kind: 'cowboy-boot', label: 'Houston Rodeo' },
      { kind: 'bbq-flame', label: 'Houston BBQ' },
      { kind: 'vinyl', label: 'H-Town Sound' },
    ],
  },
  TEN: {
    city: 'Nashville, TN',
    stampTop: '615 · NASHVILLE',
    stampMain: 'MUSIC CITY',
    stickers: [
      { kind: 'guitar', label: 'Broadway Acoustic' },
      { kind: 'vinyl', label: 'Music Row' },
      { kind: 'hot-wing', label: 'Nashville Hot Chicken' },
      { kind: 'cowboy-boot', label: 'Honky Tonk Boots' },
      { kind: 'lone-star', label: 'Tennessee Tri-Star' },
    ],
  },
  CLE: {
    city: 'Cleveland, OH',
    stampTop: '216 · CLEVELAND',
    stampMain: 'THE LAND',
    stickers: [
      { kind: 'guitar', label: 'Rock & Roll Hall of Fame' },
      { kind: 'steel-bridge', label: 'Cuyahoga Bridges' },
      { kind: 'wave', label: 'Lake Erie' },
      { kind: 'vinyl', label: 'Rock Capital' },
      { kind: 'snowflake', label: 'Dawg Pound Winter' },
    ],
  },
  CIN: {
    city: 'Cincinnati, OH',
    stampTop: '513 · WHO DEY',
    stampMain: 'QUEEN CITY',
    stickers: [
      { kind: 'steel-bridge', label: 'Roebling Suspension Bridge' },
      { kind: 'crown', label: 'Queen City' },
      { kind: 'bbq-flame', label: 'Cincy Chili' },
      { kind: 'wave', label: 'Ohio River' },
      { kind: 'fountain', label: 'Fountain Square' },
    ],
  },
  IND: {
    city: 'Indianapolis, IN',
    stampTop: '317 · INDY',
    stampMain: 'CIRCLE CITY',
    stickers: [
      { kind: 'checkered-flag', label: 'Indy 500 Brickyard' },
      { kind: 'steering-wheel', label: 'Motor Speedway' },
      { kind: 'lone-star', label: 'Hoosier Crossroads' },
      { kind: 'fountain', label: 'Monument Circle' },
      { kind: 'bolt', label: 'Fast Track' },
    ],
  },
  JAX: {
    city: 'Jacksonville, FL',
    stampTop: '904 · JAX',
    stampMain: 'DUUUVAL',
    stickers: [
      { kind: 'palm-tree', label: 'First Coast Palms' },
      { kind: 'steel-bridge', label: 'Main Street Bridge' },
      { kind: 'sunburst', label: 'Florida Sun' },
      { kind: 'wave', label: 'St. Johns River' },
      { kind: 'anchor', label: 'Jax Beaches' },
    ],
  },
  CAR: {
    city: 'Charlotte, NC',
    stampTop: '704 · KEEP POUNDING',
    stampMain: 'QUEEN CITY',
    stickers: [
      { kind: 'crown', label: 'Queen City Crown' },
      { kind: 'pine', label: 'Carolina Pines' },
      { kind: 'mountain', label: 'Blue Ridge Foothills' },
      { kind: 'checkered-flag', label: 'Charlotte Racing' },
      { kind: 'peach', label: 'Carolina Summer' },
    ],
  },
  WAS: {
    city: 'Washington, D.C.',
    stampTop: '202 · DC',
    stampMain: 'THE DMV',
    stickers: [
      { kind: 'capitol', label: 'U.S. Capitol Dome' },
      { kind: 'cherry-blossom', label: 'Tidal Basin Blossoms' },
      { kind: 'lone-star', label: 'DC Flag Star' },
      { kind: 'fountain', label: 'National Mall' },
      { kind: 'wave', label: 'Potomac River' },
    ],
  },
}

// Fix TB stamp wording
THEMES.TB.stampMain = 'TAMPA BAY'

const ALIASES: Record<string, string> = {
  WSH: 'WAS',
  LA: 'LAR',
  JAC: 'JAX',
  BLT: 'BAL',
  CLV: 'CLE',
  HST: 'HOU',
  ARZ: 'ARI',
}

const NAME_MATCH: [string, string][] = [
  ['49ers', 'SF'], ['san francisco', 'SF'],
  ['chiefs', 'KC'], ['kansas city', 'KC'],
  ['bills', 'BUF'], ['buffalo', 'BUF'],
  ['eagles', 'PHI'], ['philadelphia', 'PHI'],
  ['seahawks', 'SEA'], ['seattle', 'SEA'],
  ['packers', 'GB'], ['green bay', 'GB'],
  ['cowboys', 'DAL'], ['dallas', 'DAL'],
  ['saints', 'NO'], ['new orleans', 'NO'],
  ['raiders', 'LV'], ['las vegas', 'LV'],
  ['dolphins', 'MIA'], ['miami', 'MIA'],
  ['giants', 'NYG'], ['jets', 'NYJ'],
  ['patriots', 'NE'], ['new england', 'NE'],
  ['bears', 'CHI'], ['chicago', 'CHI'],
  ['lions', 'DET'], ['detroit', 'DET'],
  ['steelers', 'PIT'], ['pittsburgh', 'PIT'],
  ['ravens', 'BAL'], ['baltimore', 'BAL'],
  ['broncos', 'DEN'], ['denver', 'DEN'],
  ['vikings', 'MIN'], ['minnesota', 'MIN'],
  ['falcons', 'ATL'], ['atlanta', 'ATL'],
  ['buccaneers', 'TB'], ['tampa', 'TB'],
  ['rams', 'LAR'], ['chargers', 'LAC'],
  ['cardinals', 'ARI'], ['arizona', 'ARI'],
  ['texans', 'HOU'], ['houston', 'HOU'],
  ['titans', 'TEN'], ['tennessee', 'TEN'],
  ['browns', 'CLE'], ['cleveland', 'CLE'],
  ['bengals', 'CIN'], ['cincinnati', 'CIN'],
  ['colts', 'IND'], ['indianapolis', 'IND'],
  ['jaguars', 'JAX'], ['jacksonville', 'JAX'],
  ['panthers', 'CAR'], ['carolina', 'CAR'],
  ['commanders', 'WAS'], ['washington', 'WAS'],
]

export function getCityTheme(abbr?: string, teamName?: string, league: LeagueId = 'nfl'): CityTheme | null {
  if (league === 'cfb') {
    return getCfbCityTheme(abbr, teamName)
  }
  if (abbr) {
    const key = ALIASES[abbr.toUpperCase()] ?? abbr.toUpperCase()
    if (THEMES[key]) return THEMES[key]
  }
  if (teamName) {
    const lower = teamName.toLowerCase()
    for (const [needle, key] of NAME_MATCH) {
      if (lower.includes(needle)) return THEMES[key]
    }
  }
  return null
}
