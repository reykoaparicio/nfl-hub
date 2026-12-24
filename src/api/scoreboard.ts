/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { get, siteBase } from './client.ts'
import { mapGame } from './mappers.ts'
import type { Scoreboard, WeekRef } from './types.ts'

function mapWeeks(calendar: any[]): WeekRef[] {
  const out: WeekRef[] = []
  for (const block of calendar) {
    const seasonType = Number(block.value)
    if (seasonType === 4 || !block.entries) continue // 4 = off-season
    for (const en of block.entries) {
      out.push({ seasonType, week: Number(en.value), label: en.label })
    }
  }
  return out
}

export async function fetchScoreboard(week?: WeekRef, league: LeagueId = getActiveLeague()): Promise<Scoreboard> {
  const params = new URLSearchParams()
  if (week) {
    params.set('week', String(week.week))
    params.set('seasontype', String(week.seasonType))
  }
  if (league === 'cfb') {
    params.set('groups', '80') // FBS
    params.set('limit', '100')
  }
  const q = params.toString() ? `?${params.toString()}` : ''
  const j = await get(`${siteBase(league)}/scoreboard${q}`)
  const weeks = mapWeeks(j.leagues?.[0]?.calendar ?? [])
  const seasonType = j.season?.type ?? week?.seasonType ?? 2
  const weekNum = j.week?.number ?? week?.week ?? 1
  const current =
    weeks.find((w) => w.seasonType === seasonType && w.week === weekNum) ??
    { seasonType, week: weekNum, label: `Week ${weekNum}` }
  return { games: (j.events ?? []).map(mapGame), current, weeks }
}
