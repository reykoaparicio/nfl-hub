/* eslint-disable @typescript-eslint/no-explicit-any */
import { espnLeagueSlug, getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get } from './client.ts'
import type { PlayerHit } from './types.ts'

export async function searchPlayers(query: string, league: LeagueId = getActiveLeague()): Promise<PlayerHit[]> {
  const slug = espnLeagueSlug(league)
  const j = await get(
    `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(query)}&limit=8&type=player&sport=football&league=${slug}`,
  )
  return (j.items ?? [])
    .filter((p: any) => !p.league || p.league === slug)
    .map((p: any) => ({
      id: String(p.id),
      name: p.displayName,
      position: p.position?.abbreviation ?? '',
      teamAbbr: p.teamRelationships?.[0]?.core?.abbreviation ?? '',
      headshot: resolveActiveHeadshot(String(p.id), p.headshot?.href),
      url: p.link?.web ?? `https://www.espn.com/${slug}/player/_/id/${p.id}`,
    }))
}
