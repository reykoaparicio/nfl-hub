import type { Game } from '../api'

export const kickoffLocal = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

export const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })

export function timeAgo(iso: string): string {
  const ts = new Date(iso).getTime()
  if (!Number.isFinite(ts)) return ''
  const mins = Math.max(1, Math.floor((Date.now() - ts) / 60_000))
  if (mins < 60) return `${mins}m`
  if (mins < 60 * 24) return `${Math.floor(mins / 60)}h`
  return `${Math.floor(mins / 1440)}d`
}

/** Prime time = kicks off at 8pm Eastern or later (TNF / SNF / MNF), regardless of viewer timezone. */
export function isPrimeTime(game: Game): boolean {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' })
      .format(new Date(game.date)),
  )
  return hour >= 20
}

/** "13-1" or "13-1-1" → wins/losses/ties */
export function parseRecord(rec: string) {
  const parts = rec.split('-').map((n) => {
    const v = Number(n)
    return Number.isFinite(v) ? v : 0
  })
  return { w: parts[0] ?? 0, l: parts[1] ?? 0, t: parts[2] ?? 0 }
}
export const fmtRecord = ({ w, l, t }: { w: number; l: number; t: number }) =>
  t ? `${w}-${l}-${t}` : `${w}-${l}`
