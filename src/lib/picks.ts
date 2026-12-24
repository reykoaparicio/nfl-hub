import { useSyncExternalStore } from 'react'
import { notifyUserDataChanged } from './syncTrigger'

export type PickMap = Record<string, string>

export interface PickOutcome {
  weekLabel: string
  won: boolean
  date: string
}

export type PickOutcomeMap = Record<string, PickOutcome>

export interface WeekSummary {
  weekLabel: string
  won: number
  lost: number
}

export interface SeasonPickStats {
  won: number
  lost: number
  total: number
  pct: number | null
  bestWeek: WeekSummary | null
  weeks: WeekSummary[]
}

const EMPTY: PickMap = {}
const EMPTY_OUTCOMES: PickOutcomeMap = {}
const listeners = new Set<() => void>()
const cache = new Map<string, PickMap>()
const outcomeCache = new Map<string, PickOutcomeMap>()

const keyFor = (uid: string) => `nflhub:picks:${uid}`
const outcomeKeyFor = (uid: string) => `nflhub:pickoutcomes:${uid}`

function notify() {
  listeners.forEach((l) => l())
}

function read(uid: string): PickMap {
  const existing = cache.get(uid)
  if (existing) return existing
  try {
    const raw = localStorage.getItem(keyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw) as PickMap
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        cache.set(uid, parsed)
        return parsed
      }
    }
  } catch {
    // ignore malformed localStorage
  }
  cache.set(uid, EMPTY)
  return EMPTY
}

function write(uid: string, next: PickMap) {
  cache.set(uid, next)
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  notify()
  notifyUserDataChanged(uid)
}

function readOutcomes(uid: string): PickOutcomeMap {
  const existing = outcomeCache.get(uid)
  if (existing) return existing
  try {
    const raw = localStorage.getItem(outcomeKeyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw) as PickOutcomeMap
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        outcomeCache.set(uid, parsed)
        return parsed
      }
    }
  } catch {
    // ignore malformed localStorage
  }
  outcomeCache.set(uid, EMPTY_OUTCOMES)
  return EMPTY_OUTCOMES
}

function writeOutcomes(uid: string, next: PickOutcomeMap) {
  outcomeCache.set(uid, next)
  try {
    localStorage.setItem(outcomeKeyFor(uid), JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  notify()
  notifyUserDataChanged(uid)
}

export function getPickSnapshot(uid: string): { picks: PickMap; outcomes: PickOutcomeMap } {
  return { picks: read(uid), outcomes: readOutcomes(uid) }
}

export function hydratePicksFromCloud(uid: string, cloudPicks: PickMap, cloudOutcomes: PickOutcomeMap) {
  const mergedPicks: PickMap = { ...cloudPicks, ...read(uid) }
  const mergedOutcomes: PickOutcomeMap = { ...cloudOutcomes, ...readOutcomes(uid) }
  write(uid, mergedPicks)
  writeOutcomes(uid, mergedOutcomes)
}

export function computeSeasonPickStats(outcomes: PickOutcomeMap): SeasonPickStats {
  const byWeek = new Map<string, WeekSummary>()
  let won = 0
  let lost = 0
  for (const o of Object.values(outcomes)) {
    if (o.won) won++
    else lost++
    const cur = byWeek.get(o.weekLabel) ?? { weekLabel: o.weekLabel, won: 0, lost: 0 }
    if (o.won) cur.won++
    else cur.lost++
    byWeek.set(o.weekLabel, cur)
  }
  const weeks = [...byWeek.values()].sort((a, b) => a.weekLabel.localeCompare(b.weekLabel, undefined, { numeric: true }))
  const bestWeek = weeks.reduce<WeekSummary | null>((best, w) => {
    if (!best) return w
    if (w.won !== best.won) return w.won > best.won ? w : best
    return w.lost < best.lost ? w : best
  }, null)
  const total = won + lost
  return {
    won,
    lost,
    total,
    pct: total > 0 ? Math.round((won / total) * 1000) / 10 : null,
    bestWeek,
    weeks,
  }
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useGamePicks(uid: string | null | undefined) {
  const bucket = uid || 'guest'
  const picks = useSyncExternalStore(subscribe, () => read(bucket))
  const outcomes = useSyncExternalStore(subscribe, () => readOutcomes(bucket))
  const seasonStats = computeSeasonPickStats(outcomes)

  return {
    picks,
    outcomes,
    seasonStats,
    getPick: (gameId: string): string | undefined => picks[gameId],
    togglePick: (gameId: string, teamId: string) => {
      const cur = read(bucket)
      const next = { ...cur }
      if (next[gameId] === teamId) delete next[gameId]
      else next[gameId] = teamId
      write(bucket, next)
    },
    recordResolved: (entries: { gameId: string; weekLabel: string; won: boolean; date: string }[]) => {
      if (entries.length === 0) return
      const cur = readOutcomes(bucket)
      let changed = false
      const next: PickOutcomeMap = { ...cur }
      for (const e of entries) {
        const prev = cur[e.gameId]
        if (!prev || prev.won !== e.won || prev.weekLabel !== e.weekLabel) {
          next[e.gameId] = { weekLabel: e.weekLabel, won: e.won, date: e.date }
          changed = true
        }
      }
      if (changed) writeOutcomes(bucket, next)
    },
    clearGames: (gameIds: string[]) => {
      const cur = read(bucket)
      const next = { ...cur }
      for (const id of gameIds) delete next[id]
      write(bucket, next)
    },
  }
}
