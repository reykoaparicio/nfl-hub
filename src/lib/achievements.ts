import { useEffect, useSyncExternalStore } from 'react'
import { notifyUserDataChanged } from './syncTrigger'

export type AchievementCategory = 'games' | 'build' | 'pickem' | 'explorer'
export type AchievementRarity = 'common' | 'rare' | 'gold' | 'mythic'

export type AchievementId =
  // NFL 11 & Arcade (16)
  | 'eleven_draft'
  | 'eleven_a_squad'
  | 'eleven_legends'
  | 'eleven_ring'
  | 'eleven_saved'
  | 'eleven_undefeated'
  | 'grid_solve'
  | 'grid_flawless'
  | 'grid_hard'
  | 'guess_win'
  | 'guess_sniper'
  | 'guess_hard'
  | 'guess_first'
  | 'hl_streak5'
  | 'hl_streak10'
  | 'hl_streak15'
  | 'career_win'
  | 'career_first'
  // Build a Player (11)
  | 'build_forge'
  | 'build_99trait'
  | 'build_95ovr'
  | 'build_playoffs'
  | 'build_mvp'
  | 'build_triple_crown'
  | 'build_champ'
  | 'build_top5_alltime'
  | 'build_undefeated_reg'
  | 'build_goat'
  | 'build_slab_export'
  // Pick'em & Bracket (7)
  | 'pickem_first'
  | 'pickem_five'
  | 'pickem_ten_week'
  | 'pickem_sharpshooter'
  | 'bracket_chalk'
  | 'bracket_champ'
  | 'bracket_export'
  // Explorer & Account (6)
  | 'squad_rep'
  | 'follow_three'
  | 'compare_tape'
  | 'compare_export'
  | 'leaders_diff'
  | 'cmd_palette'

export interface AchievementDef {
  id: AchievementId
  title: string
  desc: string
  icon: string
  category: AchievementCategory
  rarity: AchievementRarity
  points: number
}

export interface UnlockedAchievement {
  id: AchievementId
  unlockedAt: string
  detail?: string
}

export type AchievementMap = Partial<Record<AchievementId, UnlockedAchievement>>

export interface AchievementToastItem {
  key: string
  def: AchievementDef
  saved: boolean
  detail?: string
  claimedCount?: number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // ---- NFL 11 & Daily Arcade (16) ----
  {
    id: 'eleven_draft',
    title: 'Draft Day GM',
    desc: 'Complete an 11-man Starting Lineup draft in NFL 11.',
    icon: '🎰',
    category: 'games',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'eleven_a_squad',
    title: 'All-Pro Roster',
    desc: 'Finish an NFL 11 draft with an A- or better squad grade (88+ OVR).',
    icon: '⭐',
    category: 'games',
    rarity: 'rare',
    points: 35,
  },
  {
    id: 'eleven_legends',
    title: 'Canton Reunion',
    desc: 'Draft 3 or more Historic Legends in a single NFL 11 lineup.',
    icon: '🏛️',
    category: 'games',
    rarity: 'rare',
    points: 35,
  },
  {
    id: 'eleven_ring',
    title: 'Lombardi Architect',
    desc: 'Win the Super Bowl in the NFL 11 Season Simulator.',
    icon: '🏆',
    category: 'games',
    rarity: 'gold',
    points: 50,
  },
  {
    id: 'eleven_saved',
    title: 'Banner Raised',
    desc: 'Save a championship squad to your NFL 11 Trophy Case.',
    icon: '🚩',
    category: 'games',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'eleven_undefeated',
    title: 'Perfection (20–0)',
    desc: 'Finish undefeated and capture the Super Bowl in NFL 11.',
    icon: '💎',
    category: 'games',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'grid_solve',
    title: 'Gridiron Savant',
    desc: 'Solve all 9 cells of an NFL Grid 3×3 puzzle.',
    icon: '🧩',
    category: 'games',
    rarity: 'rare',
    points: 35,
  },
  {
    id: 'grid_flawless',
    title: 'Flawless 9-for-9',
    desc: 'Complete an NFL Grid 3×3 with 100% accuracy and zero misses.',
    icon: '✨',
    category: 'games',
    rarity: 'gold',
    points: 55,
  },
  {
    id: 'grid_hard',
    title: 'Sudden Death Legend',
    desc: 'Solve all 9 cells on Hard (Sudden Death) difficulty in NFL Grid 3×3.',
    icon: '💀',
    category: 'games',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'guess_win',
    title: 'Mystery Cracked',
    desc: 'Identify the mystery NFL player in Guess the Player.',
    icon: '🕵️',
    category: 'games',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'guess_sniper',
    title: 'First-Round Read',
    desc: 'Solve Guess the Player in 3 guesses or fewer.',
    icon: '🎯',
    category: 'games',
    rarity: 'gold',
    points: 50,
  },
  {
    id: 'guess_hard',
    title: 'Film Room Guru',
    desc: 'Solve Guess the Player on Hard difficulty.',
    icon: '📽️',
    category: 'games',
    rarity: 'gold',
    points: 50,
  },
  {
    id: 'guess_first',
    title: 'Hole in One',
    desc: 'Nail Guess the Player on your very first guess.',
    icon: '🤯',
    category: 'games',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'hl_streak5',
    title: 'Stat Machine',
    desc: 'Reach a 5-game streak in Higher or Lower.',
    icon: '🔥',
    category: 'games',
    rarity: 'rare',
    points: 30,
  },
  {
    id: 'hl_streak10',
    title: 'Unstoppable Tape',
    desc: 'Reach a 10-game streak in Higher or Lower.',
    icon: '⚡',
    category: 'games',
    rarity: 'gold',
    points: 60,
  },
  {
    id: 'hl_streak15',
    title: 'Living Encyclopedia',
    desc: 'Reach a 15-game streak in Higher or Lower.',
    icon: '🧠',
    category: 'games',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'career_win',
    title: 'Journeyman Tracker',
    desc: 'Correctly guess the player in NFL Career Path.',
    icon: '🗺️',
    category: 'games',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'career_first',
    title: 'Instant Recall',
    desc: 'Nail NFL Career Path on your very first guess.',
    icon: '⚡',
    category: 'games',
    rarity: 'gold',
    points: 60,
  },

  // ---- Build a Player (11) ----
  {
    id: 'build_forge',
    title: 'Lab Creation',
    desc: 'Forge a complete 8-attribute player in Build a Player.',
    icon: '🧬',
    category: 'build',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'build_99trait',
    title: 'Maxed Out (99)',
    desc: 'Steal a rare 99-rated attribute from an NFL legend in Build a Player.',
    icon: '💯',
    category: 'build',
    rarity: 'rare',
    points: 30,
  },
  {
    id: 'build_95ovr',
    title: 'Generational Freak',
    desc: 'Build a player rated 95.0 OVR or higher.',
    icon: '🌟',
    category: 'build',
    rarity: 'rare',
    points: 35,
  },
  {
    id: 'build_playoffs',
    title: 'January Bound',
    desc: 'Lead your team to the NFL Playoffs in Build a Player.',
    icon: '❄️',
    category: 'build',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'build_mvp',
    title: 'Most Valuable',
    desc: 'Win NFL MVP, OPOY, or DPOY in a Build a Player season.',
    icon: '🥇',
    category: 'build',
    rarity: 'gold',
    points: 55,
  },
  {
    id: 'build_triple_crown',
    title: 'Historic Milestone',
    desc: 'Join a major NFL stat club (5,000 Yds, 2,000 Rush, Triple Crown, or 20 Sacks).',
    icon: '📈',
    category: 'build',
    rarity: 'gold',
    points: 60,
  },
  {
    id: 'build_champ',
    title: 'Ring Chaser',
    desc: 'Win the Super Bowl in a Build a Player season.',
    icon: '💍',
    category: 'build',
    rarity: 'gold',
    points: 50,
  },
  {
    id: 'build_top5_alltime',
    title: 'Mount Rushmore',
    desc: 'Finish Top 5 All-Time in Greatest Single Season Ever.',
    icon: '⛰️',
    category: 'build',
    rarity: 'gold',
    points: 65,
  },
  {
    id: 'build_undefeated_reg',
    title: '17–0 Regular Season',
    desc: 'Go undefeated through the entire 17-game regular season in Build a Player.',
    icon: '🛡️',
    category: 'build',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'build_goat',
    title: 'Canton Immortal',
    desc: 'Finish #1 All-Time in Greatest Single Season Ever.',
    icon: '👑',
    category: 'build',
    rarity: 'mythic',
    points: 100,
  },
  {
    id: 'build_slab_export',
    title: 'Mint Condition',
    desc: 'Download your Graded Collector Slab PNG card.',
    icon: '🃏',
    category: 'build',
    rarity: 'common',
    points: 15,
  },

  // ---- Pick'em & Bracket (5) ----
  {
    id: 'pickem_first',
    title: 'On the Board',
    desc: 'Lock in your first weekly Pick’em winner.',
    icon: '🏈',
    category: 'pickem',
    rarity: 'common',
    points: 10,
  },
  {
    id: 'pickem_five',
    title: 'Full Sunday Slate',
    desc: 'Lock in 5 or more Pick’em winners in a single week.',
    icon: '📋',
    category: 'pickem',
    rarity: 'rare',
    points: 30,
  },
  {
    id: 'pickem_ten_week',
    title: 'Sunday Oracle',
    desc: 'Hit 10 or more Pick’em winners in a single NFL week.',
    icon: '🔮',
    category: 'pickem',
    rarity: 'gold',
    points: 55,
  },
  {
    id: 'pickem_sharpshooter',
    title: 'Vegas Sharp',
    desc: 'Maintain 70%+ Pick’em accuracy across 10+ resolved picks.',
    icon: '🎰',
    category: 'pickem',
    rarity: 'mythic',
    points: 90,
  },
  {
    id: 'bracket_chalk',
    title: 'Trust the Seeds',
    desc: 'Auto-fill higher seeds in the Playoff Bracket Simulator.',
    icon: '🔢',
    category: 'pickem',
    rarity: 'common',
    points: 10,
  },
  {
    id: 'bracket_champ',
    title: 'Playoff Prophet',
    desc: 'Crown a Super Bowl Champion in the Playoff Bracket.',
    icon: '🗂️',
    category: 'pickem',
    rarity: 'rare',
    points: 25,
  },
  {
    id: 'bracket_export',
    title: 'Bracket Framed',
    desc: 'Export your Playoff Bracket as a PNG image.',
    icon: '🖼️',
    category: 'pickem',
    rarity: 'common',
    points: 15,
  },

  // ---- Explorer & Account (6) ----
  {
    id: 'squad_rep',
    title: 'Rep Your Squad',
    desc: 'Select your Favorite NFL Team in Profile & Settings.',
    icon: '📣',
    category: 'explorer',
    rarity: 'common',
    points: 10,
  },
  {
    id: 'follow_three',
    title: 'RedZone Junkie',
    desc: 'Pin 3 or more NFL teams to follow with the star icon.',
    icon: '★',
    category: 'explorer',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'compare_tape',
    title: 'Tale of the Tape',
    desc: 'Launch a head-to-head Player Comparison showdown.',
    icon: '⇄',
    category: 'explorer',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'compare_export',
    title: 'Receipt Printer',
    desc: 'Export a Player Comparison PNG card.',
    icon: '🖨️',
    category: 'explorer',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'leaders_diff',
    title: 'Scout’s Eye',
    desc: 'Open the inline Head-to-Head Diff drawer on the Leaders page.',
    icon: '🔎',
    category: 'explorer',
    rarity: 'common',
    points: 15,
  },
  {
    id: 'cmd_palette',
    title: 'Power User',
    desc: 'Open the ⌘K Quick Jump Command Palette.',
    icon: '⌨️',
    category: 'explorer',
    rarity: 'common',
    points: 10,
  },
]

export const ACHIEVEMENT_BY_ID = new Map<AchievementId, AchievementDef>(
  ACHIEVEMENTS.map((a) => [a.id, a]),
)

export const TOTAL_ACHIEVEMENT_POINTS = ACHIEVEMENTS.reduce((s, a) => s + a.points, 0)

const EMPTY: AchievementMap = {}
const listeners = new Set<() => void>()
const toastListeners = new Set<() => void>()
const cache = new Map<string, AchievementMap>()

/**
 * In-memory ONLY buffer for achievements triggered while signed out.
 * NEVER written to localStorage — if the guest refreshes without signing in, they are lost.
 * If the guest signs in during this session, they are immediately saved to their account!
 */
let sessionPending: AchievementMap = {}
let toastQueue: AchievementToastItem[] = []

const keyFor = (uid: string) => `nflhub:achievements:${uid}`

function notify() {
  listeners.forEach((l) => l())
}

function notifyToasts() {
  toastListeners.forEach((l) => l())
}

function readSaved(uid: string): AchievementMap {
  const cached = cache.get(uid)
  if (cached) return cached
  try {
    const raw = localStorage.getItem(keyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw) as AchievementMap
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        cache.set(uid, parsed)
        return parsed
      }
    }
  } catch {
    // ignore storage read errors
  }
  cache.set(uid, EMPTY)
  return EMPTY
}

export function getAchievementsSnapshot(uid: string): AchievementMap {
  return readSaved(uid)
}

export function hydrateAchievementsFromCloud(uid: string, cloud: AchievementMap) {
  const merged: AchievementMap = { ...cloud, ...readSaved(uid) }
  writeSaved(uid, merged)
}

function writeSaved(uid: string, next: AchievementMap) {
  cache.set(uid, next)
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(next))
  } catch {
    // ignore storage write errors
  }
  notify()
  notifyUserDataChanged(uid)
}

function pushToast(item: AchievementToastItem) {
  toastQueue = [...toastQueue.slice(-3), item]
  notifyToasts()
  window.setTimeout(() => {
    dismissAchievementToast(item.key)
  }, item.saved ? 5500 : 8000)
}

export function dismissAchievementToast(key: string) {
  const next = toastQueue.filter((t) => t.key !== key)
  if (next.length !== toastQueue.length) {
    toastQueue = next
    notifyToasts()
  }
}

/**
 * Unlocks an achievement.
 * - Signed-in users (`uid` provided): persists immediately to their account.
 * - Guests (`uid` null/undefined): does NOT save to storage; stores in temporary session memory
 *   and prompts them to sign in to keep it.
 */
export function unlockAchievement(
  uid: string | null | undefined,
  id: AchievementId,
  detail?: string,
): boolean {
  const def = ACHIEVEMENT_BY_ID.get(id)
  if (!def) return false
  const entry: UnlockedAchievement = { id, unlockedAt: new Date().toISOString(), detail }

  if (uid) {
    const cur = readSaved(uid)
    if (cur[id]) return false
    writeSaved(uid, { ...cur, [id]: entry })
    pushToast({
      key: `${id}-${Date.now()}`,
      def,
      saved: true,
      detail,
    })
    return true
  }

  // Guest: never write to localStorage
  if (sessionPending[id]) return false
  sessionPending = { ...sessionPending, [id]: entry }
  notify()
  pushToast({
    key: `guest-${id}-${Date.now()}`,
    def,
    saved: false,
    detail,
  })
  return true
}

/**
 * Called automatically when a user signs in — saves any unsaved achievements earned
 * earlier in this browser session directly into their signed-in account.
 */
export function claimSessionAchievements(uid: string) {
  const pendingIds = Object.keys(sessionPending) as AchievementId[]
  if (pendingIds.length === 0) return

  const cur = readSaved(uid)
  const merged: AchievementMap = { ...cur }
  let added = 0
  let firstNewDef: AchievementDef | null = null

  for (const id of pendingIds) {
    if (!merged[id] && sessionPending[id]) {
      merged[id] = sessionPending[id]
      added++
      if (!firstNewDef) firstNewDef = ACHIEVEMENT_BY_ID.get(id) ?? null
    }
  }

  sessionPending = {}
  if (added > 0) {
    writeSaved(uid, merged)
    if (firstNewDef) {
      pushToast({
        key: `claimed-${Date.now()}`,
        def: firstNewDef,
        saved: true,
        claimedCount: added,
      })
    }
  } else {
    notify()
  }
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

const subscribeToasts = (cb: () => void) => {
  toastListeners.add(cb)
  return () => {
    toastListeners.delete(cb)
  }
}

export function useAchievementToasts(): AchievementToastItem[] {
  return useSyncExternalStore(subscribeToasts, () => toastQueue)
}

export function useAchievements(uid: string | null | undefined) {
  const saved = useSyncExternalStore(subscribe, () => (uid ? readSaved(uid) : EMPTY))
  const pending = useSyncExternalStore(subscribe, () => (uid ? EMPTY : sessionPending))

  useEffect(() => {
    if (uid) claimSessionAchievements(uid)
  }, [uid])

  const unlockedCount = Object.keys(saved).length
  const pendingCount = Object.keys(pending).length
  const points = (Object.keys(saved) as AchievementId[]).reduce(
    (sum, id) => sum + (ACHIEVEMENT_BY_ID.get(id)?.points ?? 0),
    0,
  )

  return {
    saved,
    pending,
    unlockedCount,
    pendingCount,
    totalCount: ACHIEVEMENTS.length,
    points,
    totalPoints: TOTAL_ACHIEVEMENT_POINTS,
    unlock: (id: AchievementId, detail?: string) => unlockAchievement(uid, id, detail),
  }
}
