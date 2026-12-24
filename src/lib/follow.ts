import { useSyncExternalStore } from 'react'

const KEY = 'nflhub:followed-teams'
const listeners = new Set<() => void>()
let cache: string[] = read()

function read(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
function write(ids: string[]) {
  cache = ids
  localStorage.setItem(KEY, JSON.stringify(ids))
  listeners.forEach((l) => l())
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb) }

export function useFollowedTeams() {
  const ids = useSyncExternalStore(subscribe, () => cache)
  return {
    ids,
    isFollowing: (id: string) => ids.includes(id),
    toggle: (id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]),
  }
}
