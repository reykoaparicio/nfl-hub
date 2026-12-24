import { espnLeagueSlug, getActiveLeague, type LeagueId } from '../lib/league.ts'

export const siteBase = (league: LeagueId = getActiveLeague()) =>
  `https://site.api.espn.com/apis/site/v2/sports/football/${espnLeagueSlug(league)}`

export const v2Base = (league: LeagueId = getActiveLeague()) =>
  `https://site.api.espn.com/apis/v2/sports/football/${espnLeagueSlug(league)}`

export const webBase = (league: LeagueId = getActiveLeague()) =>
  `https://site.web.api.espn.com/apis/common/v3/sports/football/${espnLeagueSlug(league)}`

export const leadersBase = (league: LeagueId = getActiveLeague()) =>
  `https://site.web.api.espn.com/apis/site/v3/sports/football/${espnLeagueSlug(league)}/leaders`

export const coreBase = (league: LeagueId = getActiveLeague()) =>
  `https://sports.core.api.espn.com/v2/sports/football/leagues/${espnLeagueSlug(league)}`

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function get(url: string): Promise<any> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${url}`)
  return res.json()
}
