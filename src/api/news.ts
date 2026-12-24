/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { get, siteBase } from './client.ts'
import type { NewsItem } from './types.ts'

export async function fetchNews(
  teamId?: string,
  limit?: number,
  league: LeagueId = getActiveLeague(),
): Promise<NewsItem[]> {
  const n = limit ?? (teamId ? 25 : 50)
  const qs = teamId ? `?team=${teamId}&limit=${n}` : `?limit=${n}`
  const j = await get(`${siteBase(league)}/news${qs}`)
  return (j.articles ?? []).map((a: any) => {
    const cats: any[] = a.categories ?? []
    const athleteIds = cats
      .filter((c) => c.type === 'athlete' && (c.athleteId || c.athlete?.id))
      .map((c) => String(c.athleteId ?? c.athlete.id))
    const teamIds = cats
      .filter((c) => c.type === 'team' && (c.teamId || c.team?.id))
      .map((c) => String(c.teamId ?? c.team.id))
    return {
      id: String(a.id),
      headline: a.headline,
      description: a.description ?? '',
      published: a.published,
      image: a.images?.[0]?.url,
      url: a.links?.web?.href ?? '',
      source: 'ESPN',
      athleteIds,
      teamIds,
    }
  })
}
