import { useSyncExternalStore } from 'react'
import type { PlayerCategory } from '../api'

export type FantasyFormat = 'ppr' | 'half' | 'std'

export const FANTASY_LABELS: Record<FantasyFormat, string> = {
  ppr: 'PPR',
  half: 'Half',
  std: 'Std',
}

const KEY = 'nflhub:fantasy-format'
const listeners = new Set<() => void>()
let current: FantasyFormat = read()

function read(): FantasyFormat {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'ppr' || v === 'half' || v === 'std') return v
  } catch {
    // ignore storage errors
  }
  return 'ppr'
}

function write(fmt: FantasyFormat) {
  current = fmt
  try {
    localStorage.setItem(KEY, fmt)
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

export function useFantasyFormat() {
  const format = useSyncExternalStore(subscribe, () => current)
  return { format, setFormat: write }
}

const recMult = (fmt: FantasyFormat) => (fmt === 'ppr' ? 1 : fmt === 'half' ? 0.5 : 0)

const num = (v?: string) => {
  if (!v) return 0
  const n = parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

const OFFENSIVE_NAMES = new Set([
  'passingYards', 'passingTouchdowns', 'interceptions',
  'rushingYards', 'rushingTouchdowns',
  'receptions', 'receivingYards', 'receivingTouchdowns',
  'fumblesLost',
])

export function hasFantasyLog(names: string[]): boolean {
  return names.some((n) => OFFENSIVE_NAMES.has(n))
}

/** Calculates fantasy points from a player's GameLog stat row (parallel to `log.names`). */
export function fantasyFromLogRow(names: string[], stats: string[], fmt: FantasyFormat): number | null {
  if (!hasFantasyLog(names)) return null
  let pts = 0
  for (let i = 0; i < names.length; i++) {
    const v = num(stats[i])
    switch (names[i]) {
      case 'passingYards': pts += v * 0.04; break
      case 'passingTouchdowns': pts += v * 4; break
      case 'interceptions': pts -= v * 2; break
      case 'rushingYards': pts += v * 0.1; break
      case 'rushingTouchdowns': pts += v * 6; break
      case 'receivingYards': pts += v * 0.1; break
      case 'receivingTouchdowns': pts += v * 6; break
      case 'receptions': pts += v * recMult(fmt); break
      case 'fumblesLost': pts -= v * 2; break
    }
  }
  return Math.round(pts * 10) / 10
}

/** Calculates category fantasy points for a Game Center Box Score row. */
export function fantasyFromBoxRow(
  category: PlayerCategory,
  labels: string[],
  stats: string[],
  fmt: FantasyFormat,
): number | null {
  if (category === 'defensive') return null
  const byLabel = (lbl: string) => {
    const idx = labels.indexOf(lbl)
    return idx >= 0 ? num(stats[idx]) : 0
  }
  let pts = 0
  if (category === 'passing') {
    pts = byLabel('YDS') * 0.04 + byLabel('TD') * 4 - byLabel('INT') * 2
  } else if (category === 'rushing') {
    pts = byLabel('YDS') * 0.1 + byLabel('TD') * 6
  } else if (category === 'receiving') {
    pts = byLabel('YDS') * 0.1 + byLabel('TD') * 6 + byLabel('REC') * recMult(fmt)
  }
  return Math.round(pts * 10) / 10
}
