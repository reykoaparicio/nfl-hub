/* eslint-disable @typescript-eslint/no-explicit-any */
import { espnLeagueSlug, getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get } from './client.ts'
import type { PlayerHit } from './types.ts'

export async function searchPlayers(query: string, league: LeagueId = getActiveLeague()): Promise<PlayerHit[]> {
  const slug = espnLeagueSlug(league)
  // CFB search mixes Division II / III / NAIA walk-ons without photos alongside FBS stars — fetch a wider slice so pictured FBS players fill the results.
  const limit = league === 'cfb' ? 24 : 10
  const j = await get(
    `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(query)}&limit=${limit}&type=player&sport=football&league=${slug}`,
  )
  const mapped: PlayerHit[] = (j.items ?? [])
    .filter((p: any) => !p.league || p.league === slug)
    .map((p: any) => ({
      id: String(p.id),
      name: p.displayName,
      position: p.position?.abbreviation ?? '',
      teamAbbr: p.teamRelationships?.[0]?.core?.abbreviation ?? '',
      headshot: resolveActiveHeadshot(String(p.id), p.headshot?.href),
      url: p.link?.web ?? `https://www.espn.com/${slug}/player/_/id/${p.id}`,
    }))

  const withPhoto = mapped.filter((p) => Boolean(p.headshot))
  if (league === 'cfb' && withPhoto.length > 0) {
    return withPhoto.slice(0, 8)
  }
  return [...withPhoto, ...mapped.filter((p) => !p.headshot)].slice(0, 8)
}
