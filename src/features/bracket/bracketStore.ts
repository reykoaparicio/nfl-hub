import { useSyncExternalStore } from 'react'
import type { StandingRow } from '../../api'
import { notifyUserDataChanged } from '../../lib/syncTrigger'

export type BracketPicks = Record<string, string>

export interface Matchup {
  id: string
  label: string
  top: StandingRow | null
  bottom: StandingRow | null
  winnerId: string | null
}

const EMPTY: BracketPicks = {}
const listeners = new Set<() => void>()
const cache = new Map<string, BracketPicks>()

const keyFor = (uid: string) => `nflhub:bracket:${uid}`

function read(uid: string): BracketPicks {
  const existing = cache.get(uid)
  if (existing) return existing
  try {
    const raw = localStorage.getItem(keyFor(uid))
    if (raw) {
      const parsed = JSON.parse(raw) as BracketPicks
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        cache.set(uid, parsed)
        return parsed
      }
    }
  } catch {
    // ignore invalid storage
  }
  cache.set(uid, EMPTY)
  return EMPTY
}

function write(uid: string, next: BracketPicks) {
  cache.set(uid, next)
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  listeners.forEach((l) => l())
  notifyUserDataChanged(uid)
}

export function getBracketSnapshot(uid: string): BracketPicks {
  return read(uid)
}

export function hydrateBracketFromCloud(uid: string, cloud: BracketPicks) {
  const merged: BracketPicks = { ...cloud, ...read(uid) }
  write(uid, merged)
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useBracketPicks(uid: string | null | undefined) {
  const bucket = uid || 'guest'
  const picks = useSyncExternalStore(subscribe, () => read(bucket))
  return {
    picks,
    pick: (matchId: string, teamId: string) => {
      const cur = read(bucket)
      const next = { ...cur }
      if (next[matchId] === teamId) delete next[matchId]
      else next[matchId] = teamId
      write(bucket, next)
    },
    setAll: (next: BracketPicks) => write(bucket, next),
    reset: () => write(bucket, {}),
  }
}

function resolveWinner(m: Omit<Matchup, 'winnerId'>, picks: BracketPicks): { matchup: Matchup; winner: StandingRow | null } {
  const picked = picks[m.id]
  if (picked && m.top?.team.id === picked) return { matchup: { ...m, winnerId: picked }, winner: m.top }
  if (picked && m.bottom?.team.id === picked) return { matchup: { ...m, winnerId: picked }, winner: m.bottom }
  return { matchup: { ...m, winnerId: null }, winner: null }
}

export interface ConfBracket {
  name: string
  bye: StandingRow | null
  wildCard: Matchup[]
  divisional: Matchup[]
  championship: Matchup
  champion: StandingRow | null
}

/** Builds a conference bracket with authentic NFL Divisional round re-seeding. */
export function buildConferenceBracket(confName: string, seeds: StandingRow[], picks: BracketPicks): ConfBracket {
  const key = confName.toLowerCase()
  const top7 = seeds.slice(0, 7)
  const s = (n: number) => top7[n - 1] ?? null

  const wc1 = resolveWinner({ id: `${key}-wc-1`, label: 'Wild Card', top: s(2), bottom: s(7) }, picks)
  const wc2 = resolveWinner({ id: `${key}-wc-2`, label: 'Wild Card', top: s(3), bottom: s(6) }, picks)
  const wc3 = resolveWinner({ id: `${key}-wc-3`, label: 'Wild Card', top: s(4), bottom: s(5) }, picks)

  const wcWinners = [wc1.winner, wc2.winner, wc3.winner].filter((x): x is StandingRow => x != null)
  let div1Bottom: StandingRow | null = null
  let div2Top: StandingRow | null = null
  let div2Bottom: StandingRow | null = null

  if (wcWinners.length === 3) {
    const ordered = [...wcWinners].sort((a, b) => (a.seed ?? 9) - (b.seed ?? 9))
    // #1 seed hosts the lowest remaining seed (highest seed number)
    div1Bottom = ordered[2]
    div2Top = ordered[0]
    div2Bottom = ordered[1]
  }

  const div1 = resolveWinner({ id: `${key}-div-1`, label: 'Divisional', top: s(1), bottom: div1Bottom }, picks)
  const div2 = resolveWinner({ id: `${key}-div-2`, label: 'Divisional', top: div2Top, bottom: div2Bottom }, picks)

  // Higher seed (lower number) sits on top in Conference Championship
  const confPair = [div1.winner, div2.winner]
  const sortedConf = div1.winner && div2.winner
    ? [...confPair].sort((a, b) => (a!.seed ?? 9) - (b!.seed ?? 9))
    : confPair
  const champ = resolveWinner(
    { id: `${key}-conf`, label: `${confName} Championship`, top: sortedConf[0], bottom: sortedConf[1] },
    picks,
  )

  return {
    name: confName,
    bye: s(1),
    wildCard: [wc1.matchup, wc2.matchup, wc3.matchup],
    divisional: [div1.matchup, div2.matchup],
    championship: champ.matchup,
    champion: champ.winner,
  }
}

export function chalkPicks(conferences: { name: string; seeds: StandingRow[] }[]): BracketPicks {
  const out: BracketPicks = {}
  const champs: StandingRow[] = []
  for (const c of conferences) {
    const key = c.name.toLowerCase()
    const top7 = c.seeds.slice(0, 7)
    if (top7.length < 7) continue
    out[`${key}-wc-1`] = top7[1].team.id // #2 over #7
    out[`${key}-wc-2`] = top7[2].team.id // #3 over #6
    out[`${key}-wc-3`] = top7[3].team.id // #4 over #5
    out[`${key}-div-1`] = top7[0].team.id // #1 over #4
    out[`${key}-div-2`] = top7[1].team.id // #2 over #3
    out[`${key}-conf`] = top7[0].team.id // #1 over #2
    champs.push(top7[0])
  }
  if (champs.length === 2) {
    const best = [...champs].sort((a, b) => b.wins - a.wins || a.losses - b.losses)[0]
    out.sb = best.team.id
  }
  return out
}
