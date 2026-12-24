/* eslint-disable @typescript-eslint/no-explicit-any */
import { get } from './client.ts'
import type { PlayerHit } from './types.ts'

export async function searchPlayers(query: string): Promise<PlayerHit[]> {
  const j = await get(
    `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(query)}&limit=6&type=player&sport=football&league=nfl`,
  )
  return (j.items ?? [])
    .filter((p: any) => p.league === 'nfl')
    .map((p: any) => ({
      id: p.id,
      name: p.displayName,
      position: p.position?.abbreviation ?? '',
      teamAbbr: p.teamRelationships?.[0]?.core?.abbreviation ?? '',
      headshot: p.headshot?.href,
      url: p.link?.web ?? `https://www.espn.com/nfl/player/_/id/${p.id}`,
    }))
}
