/* eslint-disable @typescript-eslint/no-explicit-any */
import { V2, get } from './client.ts'
import { mapTeam } from './mappers.ts'
import type { StandingRow, Standings } from './types.ts'

function mapRow(en: any): StandingRow {
  const s: Record<string, string> = {}
  for (const st of en.stats) s[st.name] = st.displayValue
  return {
    team: mapTeam(en.team),
    wins: Number(s.wins), losses: Number(s.losses), ties: Number(s.ties),
    pct: s.winPercent, pf: Number(s.pointsFor), pa: Number(s.pointsAgainst),
    diff: s.differential ?? s.pointDifferential, streak: s.streak,
    seed: s.playoffSeed ? Number(s.playoffSeed) : null,
    clincher: s.clincher && s.clincher !== '0' ? s.clincher : '',
    home: s.Home, road: s.Road, div: s['vs. Div.'], conf: s['vs. Conf.'],
  }
}

const parseNum = (v: string) => Number(String(v).replace(/^\+/, '')) || 0

function byWins(a: StandingRow, b: StandingRow): number {
  return (
    b.wins - a.wins ||
    a.losses - b.losses ||
    b.ties - a.ties ||
    parseNum(b.diff) - parseNum(a.diff) ||
    (a.seed ?? 99) - (b.seed ?? 99)
  )
}

export async function fetchStandings(): Promise<Standings> {
  // level=3 groups by division; the default response is conference-level only
  const j = await get(`${V2}/standings?level=3`)
  return {
    conferences: j.children.map((conf: any) => {
      const divisions = (conf.children ?? []).map((d: any) => ({
        name: d.name,
        rows: d.standings.entries.map(mapRow).sort(byWins),
      }))
      const all: StandingRow[] = divisions.flatMap((d: { rows: StandingRow[] }) => d.rows)
      const seeds = all.filter((r) => r.seed != null).sort((a, b) => a.seed! - b.seed!)
      return { name: conf.abbreviation, divisions, seeds }
    }),
  }
}
