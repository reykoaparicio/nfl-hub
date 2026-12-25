import { useSyncExternalStore } from 'react'
import { useAuth } from '../features/auth/authContext'

const EMPTY: string[] = []
const listeners = new Set<() => void>()
const cache = new Map<string, string[]>()

const keyFor = (uid: string) => `nflhub:followed:${uid}`

function read(uid: string): string[] {
  const existing = cache.get(uid)
  if (existing) return existing
  try {
    const raw = localStorage.getItem(keyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const clean = parsed.filter((x): x is string => typeof x === 'string')
        cache.set(uid, clean)
        return clean
      }
    }
  } catch {
    // ignore malformed storage
  }
  cache.set(uid, EMPTY)
  return EMPTY
}

function write(uid: string, ids: string[]) {
  cache.set(uid, ids)
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(ids))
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

/**
 * Followed teams are tied strictly to the signed-in account.
 * Signed-out visitors see no followed teams and are prompted to create an account / sign in when clicking Follow.
 */
export function useFollowedTeams() {
  const { user, openAuth } = useAuth()
  const uid = user?.uid ?? null
  const ids = useSyncExternalStore(subscribe, () => (uid ? read(uid) : EMPTY))
  return {
    ids,
    isFollowing: (id: string) => (uid ? ids.includes(id) : false),
    toggle: (id: string) => {
      if (!uid) {
        openAuth('signup')
        return
      }
      const cur = read(uid)
      write(uid, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])
    },
  }
}
