/**
 * Tracks real leaderboard rank snapshots in localStorage so Leaders, MVP Race,
 * and Live Stat Index show authentic up/down movement arrows (▲ / ▼) ONLY when
 * a player actually moves up or down — and show nothing when they stay in place.
 */

const STORAGE_KEY = 'nflhub:rank-history:v1'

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
    store[boardKey] = { latest: current, updatedAt: Date.now() }
    saveStore(store)
  } else if (!sameRanks(existing.latest, current)) {
    prev = existing.latest
    store[boardKey] = { latest: current, prev, updatedAt: Date.now() }
    saveStore(store)
  } else {
    prev = existing.prev
  }

  if (!prev) return deltas

  for (const [id, curRank] of Object.entries(current)) {
    const prevRank = prev[id]
    if (prevRank == null || prevRank === curRank) continue
    const diff = prevRank - curRank
    if (diff > 0) {
      deltas.set(id, {
        delta: diff,
        text: `▲${diff}`,
        tone: 'up',
        tip: `Moved up ${diff} spot${diff === 1 ? '' : 's'} (from #${prevRank})`,
      })
    } else {
      const drop = Math.abs(diff)
      deltas.set(id, {
        delta: diff,
        text: `▼${drop}`,
        tone: 'dn',
        tip: `Dropped ${drop} spot${drop === 1 ? '' : 's'} (from #${prevRank})`,
      })
    }
  }

  return deltas
}
