/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get, leadersBase } from './client.ts'
import { pickDarkLogo } from './mappers.ts'
import type { LeaderCategory, LeaderEntry } from './types.ts'

const WANT: Record<string, { title: string; group: LeaderCategory['group'] }> = {
  passingYards: { title: 'Passing Yards', group: 'passing' },
  passingTouchdowns: { title: 'Passing TDs', group: 'passing' },
  quarterbackRating: { title: 'Passer Rating', group: 'passing' },
  rushingYards: { title: 'Rushing Yards', group: 'rushing' },
  rushingTouchdowns: { title: 'Rushing TDs', group: 'rushing' },
  receivingYards: { title: 'Receiving Yards', group: 'receiving' },
  receptions: { title: 'Receptions', group: 'receiving' },
  receivingTouchdowns: { title: 'Receiving TDs', group: 'receiving' },
  sacks: { title: 'Sacks', group: 'defense' },
  interceptions: { title: 'Interceptions', group: 'defense' },
  totalTackles: { title: 'Total Tackles', group: 'defense' },
}

const ORDER = Object.keys(WANT)

export async function fetchLeaders(league: LeagueId = getActiveLeague()): Promise<LeaderCategory[]> {
  const base = leadersBase(league)
  const top25 = `${base}?region=us&lang=en&contentorigin=espn&limit=25`
  let j: any
  try {
    j = await get(top25)
  } catch {
    j = await get(base)
  }
  const raw: any[] = j.leaders?.categories ?? []
  const byName = new Map<string, LeaderCategory>()

  for (const cat of raw) {
    const meta = WANT[cat.name]
    if (!meta) continue
    const leaders: LeaderEntry[] = (cat.leaders ?? [])
      .filter((l: any) => l.athlete?.id)
      .map((l: any): LeaderEntry => {
        const a = l.athlete
        const t = l.team ?? a.team ?? {}
        return {
          id: String(a.id),
          name: a.displayName ?? a.fullName ?? '',
          jersey: a.jersey ?? '',
          position: a.position?.abbreviation ?? '',
          headshot: resolveActiveHeadshot(String(a.id), a.headshot?.href),
          displayValue: String(l.displayValue ?? l.value ?? ''),
          value: Number(l.value ?? 0),
          team: {
            id: String(t.id ?? ''),
            abbr: t.abbreviation ?? '',
            name: t.displayName ?? t.name ?? '',
            logo: pickDarkLogo(t),
            color: t.color ? `#${t.color}` : '#555',
          },
        }
      })
    if (leaders.length > 0) {
      byName.set(cat.name, { name: cat.name, title: meta.title, group: meta.group, leaders })
    }
  }

  return ORDER.map((k) => byName.get(k)).filter((c): c is LeaderCategory => Boolean(c))
}
