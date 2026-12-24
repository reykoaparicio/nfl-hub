import { useSyncExternalStore } from 'react'

export type LeagueId = 'nfl' | 'cfb'

const STORAGE_KEY = 'nflhub:league'
const listeners = new Set<() => void>()

function readInitial(): LeagueId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'cfb' || raw === 'nfl') return raw
  } catch {
    // ignore storage errors
  }
  return 'nfl'
}

let currentLeague: LeagueId = readInitial()

if (typeof document !== 'undefined') {
  document.documentElement.dataset.league = currentLeague
}

export function getActiveLeague(): LeagueId {
  return currentLeague
}

export function espnLeagueSlug(league: LeagueId = currentLeague): 'nfl' | 'college-football' {
  return league === 'cfb' ? 'college-football' : 'nfl'
}

export function setActiveLeague(next: LeagueId) {
  if (next === currentLeague) return
  currentLeague = next
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.league = next
  }
  try {
    localStorage.setItem(STORAGE_KEY, next)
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

export function useLeague() {
  const league = useSyncExternalStore(subscribe, () => currentLeague)
  return {
    league,
    isCfb: league === 'cfb',
    label: league === 'cfb' ? 'CFB' : 'NFL',
    setLeague: setActiveLeague,
    toggleLeague: () => setActiveLeague(league === 'nfl' ? 'cfb' : 'nfl'),
  }
}
