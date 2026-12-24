/* eslint-disable @typescript-eslint/no-explicit-any */
import { get } from './client.ts'
import type { LeaderCategory, LeaderEntry } from './types.ts'

const BASE_URL = 'https://site.web.api.espn.com/apis/site/v3/sports/football/nfl/leaders'
const TOP25_URL = `${BASE_URL}?region=us&lang=en&contentorigin=espn&limit=25`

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

export async function fetchLeaders(): Promise<LeaderCategory[]> {
  let j: any
  try {
    j = await get(TOP25_URL)
  } catch {
    j = await get(BASE_URL)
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
          headshot: a.headshot?.href,
          displayValue: String(l.displayValue ?? l.value ?? ''),
          value: Number(l.value ?? 0),
          team: {
            id: String(t.id ?? ''),
            abbr: t.abbreviation ?? '',
            name: t.displayName ?? t.name ?? '',
            logo: t.logos?.[0]?.href ?? t.logo ?? '',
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
