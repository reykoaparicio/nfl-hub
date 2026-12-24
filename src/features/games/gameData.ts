import { useSyncExternalStore } from 'react'
import type { Roster, RosterPlayer } from '../../api'

/** Local calendar date key YYYY-MM-DD so daily puzzles reset at midnight local time. */
export function todayKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Deterministic string hash -> 32-bit unsigned seed. */
export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Fast deterministic PRNG (Mulberry32) for reproducible daily puzzles. */
export function createRng(seedStr: string): () => number {
  let a = hashSeed(seedStr) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Deduplicates all players on a team's ESPN roster (offense, defense, ST, IR, PS). */
export function flattenRoster(roster: Roster | undefined): RosterPlayer[] {
  if (!roster) return []
  const seen = new Set<string>()
  const out: RosterPlayer[] = []
  for (const g of roster.groups) {
    for (const p of g.players) {
      if (!p.id || seen.has(p.id)) continue
      seen.add(p.id)
      out.push(p)
    }
  }
  return out
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}

export type SlotRole = 'QB' | 'RB' | 'WR' | 'TE' | 'DL' | 'LB' | 'CB' | 'S'

const OFFENSE_POS = new Set(['QB', 'RB', 'FB', 'WR', 'TE', 'OT', 'OG', 'C', 'OL', 'G', 'T'])
const DEFENSE_POS = new Set(['DE', 'DT', 'NT', 'DL', 'EDGE', 'LB', 'OLB', 'ILB', 'MLB', 'CB', 'S', 'SS', 'FS', 'DB'])

export function positionSide(pos: string): 'OFF' | 'DEF' | 'ST' {
  const p = pos.toUpperCase()
  if (OFFENSE_POS.has(p)) return 'OFF'
  if (DEFENSE_POS.has(p)) return 'DEF'
  return 'ST'
}

export function matchesRole(pos: string, role: SlotRole): boolean {
  const p = pos.toUpperCase()
  switch (role) {
    case 'QB': return p === 'QB'
    case 'RB': return p === 'RB' || p === 'FB'
    case 'WR': return p === 'WR'
    case 'TE': return p === 'TE'
    case 'DL': return p === 'DE' || p === 'DT' || p === 'NT' || p === 'DL' || p === 'EDGE'
    case 'LB': return p === 'LB' || p === 'OLB' || p === 'ILB' || p === 'MLB'
    case 'CB': return p === 'CB' || p === 'DB'
    case 'S': return p === 'S' || p === 'SS' || p === 'FS' || p === 'DB'
  }
}

export const ROLE_HINT: Record<SlotRole, string> = {
  QB: 'Quarterback',
  RB: 'Running Back',
  WR: 'Wide Receiver',
  TE: 'Tight End',
  DL: 'Defensive Lineman / Edge',
  LB: 'Linebacker',
  CB: 'Cornerback',
  S: 'Safety',
}

export interface SavedDraftPlayer {
  role: SlotRole
  name: string
  teamAbbr: string
  grade: string
  isHistoric: boolean
}

export interface SavedChampDraft {
  id: string
  savedAt: string
  record: string
  undefeated: boolean
  grade: string
  ovr: number
  mvpName: string
  players: SavedDraftPlayer[]
}

export interface GamesStats {
  elevenDailyDone: string | null
  elevenBest: number
  elevenBestWins: number
  elevenRings: number
  savedDrafts: SavedChampDraft[]
  buildBestOvr: number
  buildRings: number
  buildBestSeason: number
  buildDailyDone: string | null
  gridDailyDone: string | null
  gridBest: number
  guessDailyDone: string | null
  guessStreak: number
  hlBest: number
  hlDailyDone: string | null
  careerDailyDone: string | null
  careerStreak: number
}

const DEFAULT_STATS: GamesStats = {
  elevenDailyDone: null,
  elevenBest: 0,
  elevenBestWins: 0,
  elevenRings: 0,
  savedDrafts: [],
  buildBestOvr: 0,
  buildRings: 0,
  buildBestSeason: 0,
  buildDailyDone: null,
  gridDailyDone: null,
  gridBest: 0,
  guessDailyDone: null,
  guessStreak: 0,
  hlBest: 0,
  hlDailyDone: null,
  careerDailyDone: null,
  careerStreak: 0,
}

const STORAGE_KEY = 'nflhub:games:stats'
const listeners = new Set<() => void>()
let cachedStats: GamesStats | null = null

function readStats(): GamesStats {
  if (cachedStats) return cachedStats
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<GamesStats>
      if (p && typeof p === 'object' && !Array.isArray(p)) {
        cachedStats = {
          elevenDailyDone: typeof p.elevenDailyDone === 'string' ? p.elevenDailyDone : null,
          elevenBest: typeof p.elevenBest === 'number' ? p.elevenBest : 0,
          elevenBestWins: typeof p.elevenBestWins === 'number' ? p.elevenBestWins : 0,
          elevenRings: typeof p.elevenRings === 'number' ? p.elevenRings : 0,
          savedDrafts: Array.isArray(p.savedDrafts) ? p.savedDrafts.slice(0, 12) : [],
          buildBestOvr: typeof p.buildBestOvr === 'number' ? p.buildBestOvr : 0,
          buildRings: typeof p.buildRings === 'number' ? p.buildRings : 0,
          buildBestSeason: typeof p.buildBestSeason === 'number' ? p.buildBestSeason : 0,
          buildDailyDone: typeof p.buildDailyDone === 'string' ? p.buildDailyDone : null,
          gridDailyDone: typeof p.gridDailyDone === 'string' ? p.gridDailyDone : null,
          gridBest: typeof p.gridBest === 'number' ? p.gridBest : 0,
          guessDailyDone: typeof p.guessDailyDone === 'string' ? p.guessDailyDone : null,
          guessStreak: typeof p.guessStreak === 'number' ? p.guessStreak : 0,
          hlBest: typeof p.hlBest === 'number' ? p.hlBest : 0,
          hlDailyDone: typeof p.hlDailyDone === 'string' ? p.hlDailyDone : null,
          careerDailyDone: typeof p.careerDailyDone === 'string' ? p.careerDailyDone : null,
          careerStreak: typeof p.careerStreak === 'number' ? p.careerStreak : 0,
        }
        return cachedStats
      }
    }
  } catch {
    // ignore storage errors
  }
  cachedStats = DEFAULT_STATS
  return cachedStats
}

function writeStats(next: GamesStats) {
  cachedStats = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  listeners.forEach((l) => l())
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useGamesStats() {
  const stats = useSyncExternalStore(subscribe, readStats)
  return {
    stats,
    updateStats: (patch: Partial<GamesStats>) => writeStats({ ...readStats(), ...patch }),
  }
}

export async function copyShareText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
