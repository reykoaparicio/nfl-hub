/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get, siteBase } from './client.ts'
import { pickDarkLogo } from './mappers.ts'
import type { InjuryItem } from './types.ts'

function extractPlayerId(athlete: any): string | undefined {
  if (athlete?.id) return String(athlete.id)
  const href: string | undefined = athlete?.links?.[0]?.href
  const m = /\/id\/(\d+)/.exec(href ?? '')
  return m?.[1]
}

export async function fetchInjuries(league: LeagueId = getActiveLeague()): Promise<InjuryItem[]> {
  const j = await get(`${siteBase(league)}/injuries`)
  return (j.injuries ?? []).flatMap((t: any) =>
    (t.injuries ?? []).map((i: any) => {
      const playerId = extractPlayerId(i.athlete)
      return {
        teamId: String(t.id ?? ''),
        teamName: t.displayName ?? '',
        teamAbbr: i.athlete?.team?.abbreviation,
        teamLogo: pickDarkLogo(i.athlete?.team) || undefined,
        playerId,
        headshot: resolveActiveHeadshot(playerId, i.athlete?.headshot?.href),
        name: i.athlete?.displayName ?? '',
        position: i.athlete?.position?.abbreviation ?? '',
        status: i.status,
        detail: i.details?.type ?? '',
        date: i.date,
      }
    }),
  )
}
