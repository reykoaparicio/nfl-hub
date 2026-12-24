/* eslint-disable @typescript-eslint/no-explicit-any */
import { SITE, get } from './client.ts'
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

export async function fetchScoreboard(week?: WeekRef): Promise<Scoreboard> {
  const q = week ? `?week=${week.week}&seasontype=${week.seasonType}` : ''
  const j = await get(`${SITE}/scoreboard${q}`)
  const weeks = mapWeeks(j.leagues?.[0]?.calendar ?? [])
  const seasonType = j.season?.type ?? week?.seasonType ?? 2
  const weekNum = j.week?.number ?? week?.week ?? 1
  const current =
    weeks.find((w) => w.seasonType === seasonType && w.week === weekNum) ??
    { seasonType, week: weekNum, label: `Week ${weekNum}` }
  return { games: (j.events ?? []).map(mapGame), current, weeks }
}
