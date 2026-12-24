/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Game, GameState, Leader, Side, Situation, Team } from './types.ts'

/**
 * Converts a light-background ESPN team logo URL (`.../500/...`) to ESPN's official
 * dark-background variant (`.../500-dark/...`) so dark/black logos stay clearly visible.
 */
export function toDarkLogoUrl(url?: string): string {
  if (!url) return ''
  return url.replace(
    /\/i\/teamlogos\/(ncaa|nfl)\/500\/(?!scoreboard\/)/i,
    '/i/teamlogos/$1/500-dark/',
  )
}

/** Picks the best dark-background logo from an ESPN team object (`logos[]` or `logo`). */
export function pickDarkLogo(t: any): string {
  if (!t) return ''
  const logos: any[] = Array.isArray(t.logos) ? t.logos : []
  const darkFull =
    logos.find((l) => Array.isArray(l?.rel) && l.rel.includes('dark') && !l.rel.includes('scoreboard')) ??
    logos.find((l) => Array.isArray(l?.rel) && l.rel.includes('primary_logo_on_black_color')) ??
    logos.find((l) => Array.isArray(l?.rel) && l.rel.includes('dark'))
  if (darkFull?.href) return darkFull.href
  const fallback: string = t.logo ?? logos[0]?.href ?? ''
  return toDarkLogoUrl(fallback)
}

export const mapTeam = (t: any): Team => ({
  id: t.id,
  abbr: t.abbreviation ?? t.abbr,
  name: t.displayName ?? t.name,
  logo: pickDarkLogo(t),
  color: t.color ? `#${t.color}` : '#555',
})

export function mapSide(c: any): Side {
  return {
    team: mapTeam(c.team),
    score: (() => {
      const raw = typeof c.score === 'object' ? c.score?.displayValue : c.score // schedule endpoint nests it
      return raw != null && raw !== '' ? Number(raw) : null
    })(),
    record: c.records?.find((r: any) => r.type === 'total')?.summary ?? '',
    linescores: (c.linescores ?? []).map((l: any) => Number(l.value ?? l.displayValue)),
    homeAway: c.homeAway,
    winner: !!c.winner,
  }
}

const LEADER_LABELS: Record<string, string> = {
  passingYards: 'PASS', rushingYards: 'RUSH', receivingYards: 'REC',
}

function mapLeaders(comp: any): Leader[] {
  const abbrById = new Map<string, string>(
    comp.competitors.map((c: any) => [c.team.id, c.team.abbreviation]),
  )
  return (comp.leaders ?? [])
    .filter((l: any) => LEADER_LABELS[l.name] && l.leaders?.[0])
    .map((l: any) => ({
      label: LEADER_LABELS[l.name],
      player: l.leaders[0].athlete?.shortName ?? '',
      line: l.leaders[0].displayValue,
      teamAbbr: abbrById.get(l.leaders[0].team?.id) ?? '',
    }))
}

/** ESPN only sends `situation` while a game is live. Fields are read defensively. */
function mapSituation(comp: any): Situation | undefined {
  const s = comp.situation
  if (!s) return undefined
  const toEz = typeof s.lastPlay?.end?.yardsToEndzone === 'number'
    ? s.lastPlay.end.yardsToEndzone
    : (typeof s.yardsToEndzone === 'number' ? s.yardsToEndzone : undefined)
  return {
    downDistance: s.downDistanceText ?? s.shortDownDistanceText ?? '',
    possessionTeamId: s.possession ?? s.team?.id,
    redZone: !!s.isRedZone,
    down: typeof s.down === 'number' ? s.down : undefined,
    distance: typeof s.distance === 'number' ? s.distance : undefined,
    yardsToEndzone: toEz,
    spotText: s.possessionText ?? s.lastPlay?.end?.possessionText ?? '',
  }
}

function liveStatusText(status: any): string {
  const t = status.type
  if (t.name === 'STATUS_HALFTIME') return 'Halftime'
  if (t.name === 'STATUS_END_PERIOD') return `End Q${status.period}`
  const p = status.period
  return `${p > 4 ? 'OT' : `Q${p}`} ${status.displayClock}`
}

export function mapGame(e: any): Game {
  const comp = e.competitions[0]
  const type = comp.status?.type ?? e.status.type
  const sides = comp.competitors.map(mapSide)
  const networks: string[] = [...new Set<string>((comp.broadcasts ?? []).flatMap((b: any) => b.names ?? []))]
  return {
    id: e.id,
    date: e.date,
    state: type.state as GameState,
    statusText: type.state === 'in' ? liveStatusText(comp.status ?? e.status) : type.shortDetail,
    venue: comp.venue?.fullName ?? '',
    broadcast: networks.join(', '),
    networks,
    odds: comp.odds?.[0]?.details
      ? { details: comp.odds[0].details, overUnder: comp.odds[0].overUnder }
      : undefined,
    situation: type.state === 'in' ? mapSituation(comp) : undefined,
    leaders: type.state === 'post' ? mapLeaders(comp) : [],
    home: sides.find((s: Side) => s.homeAway === 'home')!,
    away: sides.find((s: Side) => s.homeAway === 'away')!,
  }
}
