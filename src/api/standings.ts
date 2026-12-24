/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { get, siteBase, v2Base } from './client.ts'
import { mapTeam } from './mappers.ts'
import type { PollEntry, PollRanking, StandingRow, Standings } from './types.ts'

function mapRow(en: any): StandingRow {
  const s: Record<string, string> = {}
  for (const st of en.stats ?? []) s[st.name] = st.displayValue
  return {
    team: mapTeam(en.team),
    wins: Number(s.wins ?? 0),
    losses: Number(s.losses ?? 0),
    ties: Number(s.ties ?? 0),
    pct: s.winPercent ?? '.000',
    pf: Number(s.pointsFor ?? 0),
    pa: Number(s.pointsAgainst ?? 0),
    diff: s.differential ?? s.pointDifferential ?? '0',
    streak: s.streak ?? '',
    seed: s.playoffSeed ? Number(s.playoffSeed) : null,
    clincher: s.clincher && s.clincher !== '0' ? s.clincher : '',
    home: s.Home ?? '',
    road: s.Road ?? '',
    div: s['vs. Div.'] ?? '',
    conf: s['vs. Conf.'] ?? '',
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

const CFB_CONF_ORDER = [
  'SEC', 'Big Ten', 'Big 12', 'ACC', 'FBS Indep.',
  'American', 'Mountain West', 'Pac-12', 'Sun Belt', 'MAC', 'CUSA',
]

export async function fetchStandings(league: LeagueId = getActiveLeague()): Promise<Standings> {
  if (league === 'cfb') {
    const j = await get(`${v2Base('cfb')}/standings`)
    const conferences = (j.children ?? []).map((conf: any) => {
      const confName: string = conf.shortName ?? conf.abbreviation ?? conf.name ?? 'FBS'
      const divisions = conf.children?.length
        ? conf.children.map((d: any) => ({
            name: d.name ?? confName,
            rows: (d.standings?.entries ?? []).map(mapRow).sort(byWins),
          }))
        : [
            {
              name: conf.name ?? confName,
              rows: (conf.standings?.entries ?? []).map(mapRow).sort(byWins),
            },
          ]
      const all: StandingRow[] = divisions.flatMap((d: { rows: StandingRow[] }) => d.rows)
      const seeds = [...all].sort(byWins)
      return { name: confName, divisions, seeds }
    })
    conferences.sort((a: { name: string }, b: { name: string }) => {
      const ia = CFB_CONF_ORDER.indexOf(a.name)
      const ib = CFB_CONF_ORDER.indexOf(b.name)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
    return { conferences }
  }

  // NFL: level=3 groups by division; the default response is conference-level only
  const j = await get(`${v2Base('nfl')}/standings?level=3`)
  return {
    conferences: (j.children ?? []).map((conf: any) => {
      const divisions = (conf.children ?? []).map((d: any) => ({
        name: d.name,
        rows: (d.standings?.entries ?? []).map(mapRow).sort(byWins),
      }))
      const all: StandingRow[] = divisions.flatMap((d: { rows: StandingRow[] }) => d.rows)
      const seeds = all.filter((r) => r.seed != null).sort((a, b) => a.seed! - b.seed!)
      return { name: conf.abbreviation, divisions, seeds }
    }),
  }
}

/** Fetches live College Football polls (CFP Rankings, CFP Seedings, AP Top 25, Coaches Poll). */
export async function fetchCfbRankings(): Promise<PollRanking[]> {
  const j = await get(`${siteBase('cfb')}/rankings`)
  return (j.rankings ?? []).map((poll: any): PollRanking => ({
    id: String(poll.id ?? poll.type ?? poll.name),
    name: poll.name ?? '',
    shortName: poll.shortName ?? poll.name ?? '',
    ranks: (poll.ranks ?? []).map((r: any): PollEntry => ({
      rank: Number(r.current ?? 0),
      previous: typeof r.previous === 'number' && r.previous > 0 ? r.previous : null,
      trend: String(r.trend ?? ''),
      points: Number(r.points ?? 0),
      firstPlaceVotes: Number(r.firstPlaceVotes ?? 0),
      record: String(r.recordSummary ?? ''),
      team: mapTeam({
        ...r.team,
        displayName: r.team?.nickname
          ? `${r.team.location ?? ''} ${r.team.name ?? ''}`.trim()
          : r.team?.displayName ?? r.team?.location ?? r.team?.name ?? '',
        logo: r.team?.logo ?? r.team?.logos?.[0]?.href ?? '',
      }),
    })),
  }))
}
