import { useSyncExternalStore } from 'react'
import { notifyUserDataChanged } from './syncTrigger'

export interface UserPrefs {
  favoriteTeamId: string | null
  showCityStickers: boolean
  matchTeamAccent: boolean
}

const DEFAULT_PREFS: UserPrefs = {
  favoriteTeamId: null,
  showCityStickers: true,
  matchTeamAccent: false,
}
const listeners = new Set<() => void>()
const cache = new Map<string, UserPrefs>()

const keyFor = (uid: string) => `nflhub:prefs:${uid}`

function read(uid: string): UserPrefs {
  const existing = cache.get(uid)
  if (existing) return existing
  try {
    const raw = localStorage.getItem(keyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPrefs>
      const prefs: UserPrefs = {
        favoriteTeamId: typeof parsed.favoriteTeamId === 'string' ? parsed.favoriteTeamId : null,
        showCityStickers: typeof parsed.showCityStickers === 'boolean' ? parsed.showCityStickers : true,
        matchTeamAccent: typeof parsed.matchTeamAccent === 'boolean' ? parsed.matchTeamAccent : false,
      }
      cache.set(uid, prefs)
      return prefs
    }
  } catch {
    // ignore malformed localStorage
  }
  cache.set(uid, DEFAULT_PREFS)
  return DEFAULT_PREFS
}

function write(uid: string, next: UserPrefs) {
  cache.set(uid, next)
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  listeners.forEach((l) => l())
  notifyUserDataChanged(uid)
}

export function getPrefsSnapshot(uid: string): UserPrefs {
  return read(uid)
}

export function hydratePrefsFromCloud(uid: string, cloud: Partial<UserPrefs>) {
  const cur = read(uid)
  const merged: UserPrefs = {
    favoriteTeamId: typeof cloud.favoriteTeamId === 'string' ? cloud.favoriteTeamId : cur.favoriteTeamId,
    showCityStickers: typeof cloud.showCityStickers === 'boolean' ? cloud.showCityStickers : cur.showCityStickers,
    matchTeamAccent: typeof cloud.matchTeamAccent === 'boolean' ? cloud.matchTeamAccent : cur.matchTeamAccent,
  }
  write(uid, merged)
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useUserPrefs(uid: string | null | undefined) {
  const signedInUid = uid || null
  const prefs = useSyncExternalStore(subscribe, () => (signedInUid ? read(signedInUid) : DEFAULT_PREFS))
  return {
    prefs,
    setFavoriteTeam: (favoriteTeamId: string | null) => {
      if (!signedInUid) return
      write(signedInUid, { ...read(signedInUid), favoriteTeamId })
    },
    setShowCityStickers: (showCityStickers: boolean) => {
      if (!signedInUid) return
      write(signedInUid, { ...read(signedInUid), showCityStickers })
    },
    setMatchTeamAccent: (matchTeamAccent: boolean) => {
      if (!signedInUid) return
      write(signedInUid, { ...read(signedInUid), matchTeamAccent })
    },
  }
}
