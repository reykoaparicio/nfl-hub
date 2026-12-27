/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get, webBase } from './client.ts'
import { pickDarkLogo, toDarkLogoUrl } from './mappers.ts'
import type { GameLog, GameLogRow, PlayerProfile, StatCategory } from './types.ts'

const athleteBase = (league: LeagueId) => `${webBase(league)}/athletes`

/** ESPN sends day-first "17/9/1995", which US readers misparse — spell the month out. */
function formatDob(dob?: string): string {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dob ?? '')
  if (!m) return dob ?? ''
  return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
}

export async function fetchPlayer(id: string, league: LeagueId = getActiveLeague()): Promise<PlayerProfile> {
  const a = (await get(`${athleteBase(league)}/${id}`)).athlete
  const born = [formatDob(a.displayDOB), a.displayBirthPlace].filter(Boolean).join(' · ')
  return {
    id: String(a.id),
    name: a.displayName ?? a.fullName,
    jersey: a.jersey ?? '',
    position: a.position?.abbreviation ?? '',
    positionName: a.position?.displayName ?? '',
    headshot: resolveActiveHeadshot(String(a.id), a.headshot?.href),
    team: a.team
      ? {
          id: a.team.id,
          name: a.team.displayName,
          abbr: a.team.abbreviation ?? '',
          logo: pickDarkLogo(a.team),
          color: a.team.color ? `#${a.team.color}` : '#555',
          altColor: a.team.alternateColor ? `#${a.team.alternateColor}` : undefined,
        }
      : undefined,
    height: a.displayHeight ?? '',
    weight: a.displayWeight ?? '',
    age: a.age,
    born,
    college: a.college?.name ?? '',
    experience: a.displayExperience ?? '',
    draft: a.displayDraft ?? '',
    status: a.status?.name ?? '',
    summaryTitle: a.statsSummary?.displayName ?? '',
    summary: (a.statsSummary?.statistics ?? []).map((s: any) => ({
      label: s.shortDisplayName ?? s.displayName,
      value: s.displayValue,
      rank: s.rankDisplayValue ?? '',
    })),
  }
}

/** Career stats, one table per category (passing, rushing, …). Empty for players with no stats. */
export async function fetchPlayerStats(id: string, league: LeagueId = getActiveLeague()): Promise<StatCategory[]> {
  let j: any
  try {
    j = await get(`${athleteBase(league)}/${id}/stats`)
  } catch (e) {
    // ESPN answers 404 (not an empty list) for players who have never recorded a stat, e.g. linemen.
    if (String(e).includes(' 404 ')) return []
    throw e
  }
  return (j.categories ?? [])
    .filter((c: any) => c.statistics?.length)
    .map((c: any) => ({
      name: c.name,
      title: c.displayName,
      labels: c.labels,
      seasons: c.statistics.map((s: any) => ({
        year: s.season?.displayName ?? '',
        teamId: s.teamId ?? '',
        stats: s.stats,
      })).reverse(), // newest first
      career: c.totals ?? [],
    }))
}

export async function fetchGameLog(id: string, league: LeagueId = getActiveLeague()): Promise<GameLog> {
  const j = await get(`${athleteBase(league)}/${id}/gamelog`)
  const games: GameLogRow[] = []
  let totals: string[] = []
  for (const type of j.seasonTypes ?? []) {
    const cat = type.categories?.[0]
    if (!cat) continue
    if (!totals.length) totals = cat.totals ?? [] // regular season is listed first
    for (const e of cat.events ?? []) {
      const meta = j.events?.[e.eventId]
      if (!meta) continue
      games.push({
        eventId: e.eventId,
        week: meta.week ?? 0,
        date: meta.gameDate,
        atVs: meta.atVs,
        opp: { abbr: meta.opponent?.abbreviation ?? '', logo: toDarkLogoUrl(meta.opponent?.logo ?? '') },
        result: meta.gameResult ?? '',
        score: meta.score ?? '',
        stats: e.stats,
      })
    }
  }
  games.sort((a, b) => b.date.localeCompare(a.date)) // newest first
  const groups = (j.categories ?? []).map((c: any) => ({ title: c.displayName, count: c.count }))
  return { labels: j.labels ?? [], names: j.names ?? [], groups, games, totals }
}
