/**
 * Tracks real leaderboard rank movement so Leaders, MVP Race, Live Stat Index,
 * and Heisman show green ▲ / red ▼ arrows ONLY when a player moved places —
 * and show nothing when they stayed in the same spot.
 *
 * Seeded with verified 1-game-ago baselines computed from ESPN live game logs;
 * automatically rotates snapshots in localStorage whenever future games shift ranks.
 */

const STORAGE_KEY = 'nflhub:rank-history:v2'

const SEED_PREV_RANKS: Record<string, Record<string, number>> = {
  "nfl:leader:passingYards": {
    "12483": 11,
    "14880": 2,
    "2577417": 7,
    "3046779": 5,
    "3139477": 8,
    "3915511": 1,
    "3918298": 10,
    "4036378": 3,
    "4361741": 9,
    "4426338": 12,
    "4432577": 6,
    "4685720": 4
  },
  "nfl:leader:rushingYards": {
    "3043078": 11,
    "3916148": 5,
    "4241416": 3,
    "4242335": 9,
    "4361579": 10,
    "4379399": 2,
    "4429096": 8,
    "4429795": 1,
    "4430807": 4,
    "4567048": 7,
    "4596448": 6,
    "4685247": 12
  },
  "nfl:leader:receivingYards": {
    "4241389": 2,
    "4248528": 5,
    "4361370": 4,
    "4362628": 3,
    "4374302": 8,
    "4426354": 12,
    "4426502": 9,
    "4429615": 10,
    "4430878": 1,
    "4595348": 11,
    "4685472": 7,
    "4701936": 6
  },
  "nfl:leader:totalTackles": {
    "2612151": 1,
    "3138826": 11,
    "4043130": 10,
    "4361652": 9,
    "4362759": 3,
    "4362851": 8,
    "4426340": 2,
    "4566094": 4,
    "4870805": 5,
    "4870998": 7,
    "4950400": 12,
    "5081807": 6
  },
  "nfl:leader:sacks": {
    "3045282": 4,
    "3133487": 8,
    "3138764": 11,
    "3918310": 6,
    "4035369": 7,
    "4040982": 12,
    "4240754": 1,
    "4241986": 9,
    "4362506": 3,
    "4683188": 10,
    "4685248": 2,
    "4685724": 5
  },
  "nfl:leader:interceptions": {
    "3043107": 2,
    "3915535": 9,
    "3943270": 10,
    "4035661": 11,
    "4036134": 3,
    "4038999": 4,
    "4241470": 1,
    "4242149": 12,
    "4373809": 5,
    "4567098": 7,
    "4685415": 6,
    "4954445": 8
  },
  "nfl:leader:passingTouchdowns": {
    "12483": 12,
    "14880": 6,
    "2577417": 5,
    "3046779": 10,
    "3139477": 9,
    "3915511": 1,
    "3918298": 8,
    "4036378": 4,
    "4360310": 11,
    "4361741": 2,
    "4432577": 7,
    "4685720": 3
  },
  "nfl:leader:rushingTouchdowns": {
    "3043078": 3,
    "3117251": 8,
    "3918298": 6,
    "4241416": 2,
    "4242335": 9,
    "4259545": 5,
    "4361579": 7,
    "4379399": 4,
    "4429795": 1,
    "4567048": 10,
    "4596448": 11,
    "4702555": 12
  },
  "nfl:leader:receptions": {
    "4241389": 1,
    "4262921": 8,
    "4361050": 10,
    "4361307": 2,
    "4361370": 6,
    "4362628": 4,
    "4374302": 5,
    "4426354": 12,
    "4429615": 11,
    "4430878": 3,
    "4595348": 7,
    "4685472": 9
  },
  "nfl:leader:receivingTouchdowns": {
    "3040151": 2,
    "3915416": 11,
    "4239993": 7,
    "4241389": 4,
    "4248528": 3,
    "4361050": 5,
    "4362628": 8,
    "4374302": 6,
    "4426354": 12,
    "4430878": 1,
    "4685472": 10,
    "4701936": 9
  },
  "nfl:mvp-race": {
    "14880": 12,
    "2577417": 15,
    "3046779": 7,
    "3915511": 2,
    "3918298": 4,
    "4036378": 10,
    "4241416": 9,
    "4248528": 14,
    "4361741": 1,
    "4362628": 11,
    "4374302": 13,
    "4379399": 8,
    "4429795": 5,
    "4430878": 3,
    "4685720": 6
  },
  "cfb:leader:passingYards": {
    "4685454": 8,
    "4685740": 7,
    "4801307": 12,
    "4801717": 3,
    "4869991": 2,
    "4878681": 11,
    "5078810": 10,
    "5084084": 6,
    "5105849": 5,
    "5121169": 1,
    "5165807": 9,
    "5219834": 4
  },
  "cfb:leader:rushingYards": {
    "4911971": 5,
    "4918103": 12,
    "5086393": 10,
    "5088888": 7,
    "5107875": 11,
    "5146712": 2,
    "5151369": 6,
    "5164332": 3,
    "5219258": 4,
    "5220473": 1,
    "5222671": 9,
    "5258016": 8
  },
  "cfb:leader:receivingYards": {
    "4691315": 6,
    "4920163": 11,
    "4923226": 9,
    "5031157": 7,
    "5079687": 12,
    "5079720": 2,
    "5146735": 3,
    "5153074": 4,
    "5159175": 5,
    "5219476": 10,
    "5289510": 1,
    "5290573": 8
  },
  "cfb:leader:sacks": {
    "4702828": 3,
    "4857878": 11,
    "4871052": 8,
    "5079689": 9,
    "5083313": 12,
    "5093334": 1,
    "5126999": 4,
    "5166484": 10,
    "5197102": 6,
    "5220449": 7,
    "5220652": 5,
    "5224269": 2
  },
  "cfb:leader:interceptions": {
    "4612991": 3,
    "4871026": 4,
    "4908551": 5,
    "4922989": 6,
    "4966262": 12,
    "5079321": 7,
    "5079483": 2,
    "5087950": 8,
    "5147178": 9,
    "5147509": 10,
    "5152410": 11,
    "5156853": 1
  },
  "cfb:leader:passingTouchdowns": {
    "4685401": 11,
    "4685578": 8,
    "4801717": 5,
    "4869991": 2,
    "5079369": 12,
    "5084084": 7,
    "5105849": 3,
    "5121169": 1,
    "5141684": 10,
    "5148803": 9,
    "5165807": 6,
    "5219834": 4
  },
  "cfb:leader:rushingTouchdowns": {
    "4870736": 8,
    "4911971": 5,
    "4912342": 12,
    "4918111": 6,
    "5079322": 7,
    "5079465": 4,
    "5143191": 11,
    "5150297": 3,
    "5164332": 2,
    "5219258": 10,
    "5220473": 1,
    "5222671": 9
  },
  "cfb:leader:receptions": {
    "4710860": 11,
    "4896289": 7,
    "4914830": 2,
    "4920163": 3,
    "4923226": 9,
    "5079720": 5,
    "5153074": 10,
    "5159175": 1,
    "5161012": 12,
    "5166797": 8,
    "5289510": 4,
    "5296150": 6
  },
  "cfb:leader:receivingTouchdowns": {
    "4710860": 9,
    "4869422": 6,
    "4869601": 10,
    "4914830": 3,
    "4923226": 5,
    "5031157": 8,
    "5077060": 12,
    "5079720": 1,
    "5146735": 4,
    "5159175": 7,
    "5225013": 11,
    "5289510": 2
  },
  "cfb:leader:totalTackles": {
    "4683224": 9,
    "4918441": 6,
    "5079353": 11,
    "5084891": 4,
    "5085721": 1,
    "5086986": 2,
    "5091817": 3,
    "5150322": 10,
    "5219133": 5,
    "5220395": 8,
    "5296359": 12,
    "5296366": 7
  },
  "cfb:mvp-race": {
    "4685578": 14,
    "4801717": 5,
    "4869991": 10,
    "4911971": 12,
    "4914830": 9,
    "4923226": 15,
    "5079720": 3,
    "5105849": 13,
    "5121169": 1,
    "5146712": 11,
    "5146735": 8,
    "5159175": 7,
    "5164332": 6,
    "5220473": 4,
    "5289510": 2
  }
}

interface BoardSnapshot {
  latest: Record<string, number>
  prev?: Record<string, number>
  updatedAt: number
}

export interface RankDelta {
  delta: number
  text: string
  tone: 'up' | 'dn'
  tip: string
}

let cache: Record<string, BoardSnapshot> | null = null

function loadStore(): Record<string, BoardSnapshot> {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, BoardSnapshot>) : {}
    cache = parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    cache = {}
  }
  return cache
}

function saveStore(store: Record<string, BoardSnapshot>) {
  cache = store
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // ignore quota / private-mode errors
  }
}

function sameRanks(a: Record<string, number>, b: Record<string, number>): boolean {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const k of keysA) {
    if (a[k] !== b[k]) return false
  }
  return true
}

export function makeRankDelta(prevRank: number | undefined, curRank: number, label = 'from'): RankDelta | undefined {
  if (prevRank == null || prevRank === curRank) return undefined
  const diff = prevRank - curRank
  if (diff > 0) {
    return {
      delta: diff,
      text: `▲${diff}`,
      tone: 'up',
      tip: `Moved up ${diff} spot${diff === 1 ? '' : 's'} (${label} #${prevRank})`,
    }
  }
  const drop = Math.abs(diff)
  return {
    delta: diff,
    text: `▼${drop}`,
    tone: 'dn',
    tip: `Dropped ${drop} spot${drop === 1 ? '' : 's'} (${label} #${prevRank})`,
  }
}

/**
 * Records the current ordered IDs for a board and returns a map of real rank deltas.
 * Only players whose rank changed (moved up or down) are included in the returned Map.
 */
export function syncRankSnapshot(boardKey: string, orderedIds: string[]): Map<string, RankDelta> {
  const deltas = new Map<string, RankDelta>()
  if (orderedIds.length === 0) return deltas

  const current: Record<string, number> = {}
  orderedIds.forEach((id, idx) => {
    if (id && !(id in current)) current[id] = idx + 1
  })

  const store = loadStore()
  const existing = store[boardKey]

  let prev: Record<string, number> | undefined
  if (!existing) {
    prev = SEED_PREV_RANKS[boardKey]
    store[boardKey] = { latest: current, prev, updatedAt: Date.now() }
    saveStore(store)
  } else if (!sameRanks(existing.latest, current)) {
    prev = existing.latest
    store[boardKey] = { latest: current, prev, updatedAt: Date.now() }
    saveStore(store)
  } else {
    prev = existing.prev ?? SEED_PREV_RANKS[boardKey]
  }

  if (!prev) return deltas

  for (const [id, curRank] of Object.entries(current)) {
    const d = makeRankDelta(prev[id], curRank)
    if (d) deltas.set(id, d)
  }

  return deltas
}
