import { useSyncExternalStore } from 'react'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getBracketSnapshot, hydrateBracketFromCloud, type BracketPicks } from '../features/bracket/bracketStore'
import {
  getAchievementsSnapshot,
  hydrateAchievementsFromCloud,
  type AchievementMap,
} from './achievements'
import { db } from './firebase'
import {
  getPickSnapshot,
  hydratePicksFromCloud,
  type PickMap,
  type PickOutcomeMap,
} from './picks'
import { registerCloudPushHandler, withSuppressedCloudPush } from './syncTrigger'
import { getPrefsSnapshot, hydratePrefsFromCloud, type UserPrefs } from './userPrefs'

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'unconfigured'

interface CloudUserDoc {
  prefs?: Partial<UserPrefs>
  achievements?: AchievementMap
  picks?: PickMap
  pickOutcomes?: PickOutcomeMap
  bracket?: BracketPicks
}

let status: CloudSyncState = db ? 'idle' : 'unconfigured'
let lastSyncedAt: string | null = null
const statusListeners = new Set<() => void>()
const pendingTimers = new Map<string, number>()

function setStatus(next: CloudSyncState) {
  status = next
  if (next === 'synced') lastSyncedAt = new Date().toISOString()
  statusListeners.forEach((l) => l())
}

async function pushUserToCloud(uid: string): Promise<void> {
  if (!db) {
    setStatus('unconfigured')
    return
  }
  setStatus('syncing')
  try {
    const { picks, outcomes } = getPickSnapshot(uid)
    const payload = {
      prefs: getPrefsSnapshot(uid),
      achievements: getAchievementsSnapshot(uid),
      picks,
      pickOutcomes: outcomes,
      bracket: getBracketSnapshot(uid),
      updatedAt: serverTimestamp(),
    }
    await setDoc(doc(db, 'users', uid), payload, { merge: true })
    setStatus('synced')
  } catch {
    // Gracefully stay usable offline or if Firestore hasn't been enabled/deployed in the project yet.
    setStatus('offline')
  }
}

export function scheduleCloudPush(uid: string) {
  if (!db || !uid || uid === 'guest') return
  const existing = pendingTimers.get(uid)
  if (existing != null) window.clearTimeout(existing)
  const id = window.setTimeout(() => {
    pendingTimers.delete(uid)
    void pushUserToCloud(uid)
  }, 700)
  pendingTimers.set(uid, id)
}

registerCloudPushHandler(scheduleCloudPush)

/**
 * Pulls `/users/{uid}` from Cloud Firestore on sign-in, merges cloud + local data without losing
 * any unlocked achievements or picks, and pushes the unified snapshot back to Firestore.
 */
export async function syncUserFromCloud(uid: string): Promise<void> {
  if (!db) {
    setStatus('unconfigured')
    return
  }
  setStatus('syncing')
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    if (snap.exists()) {
      const data = snap.data() as CloudUserDoc
      withSuppressedCloudPush(() => {
        if (data.prefs && typeof data.prefs === 'object') {
          hydratePrefsFromCloud(uid, data.prefs)
        }
        if (data.achievements && typeof data.achievements === 'object') {
          hydrateAchievementsFromCloud(uid, data.achievements)
        }
        if (
          (data.picks && typeof data.picks === 'object') ||
          (data.pickOutcomes && typeof data.pickOutcomes === 'object')
        ) {
          hydratePicksFromCloud(uid, data.picks ?? {}, data.pickOutcomes ?? {})
        }
        if (data.bracket && typeof data.bracket === 'object') {
          hydrateBracketFromCloud(uid, data.bracket)
        }
      })
    }
    await pushUserToCloud(uid)
  } catch {
    setStatus('offline')
  }
}

const subscribe = (cb: () => void) => {
  statusListeners.add(cb)
  return () => {
    statusListeners.delete(cb)
  }
}

export function useCloudSyncStatus() {
  const state = useSyncExternalStore(subscribe, () => status)
  const syncedAt = useSyncExternalStore(subscribe, () => lastSyncedAt)
  return { state, syncedAt }
}
