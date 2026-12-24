import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchCfbRankings, fetchStandings, type StandingRow, type Team } from '../api'
import { useLeague } from '../lib/league'

export interface TeamInfo { team: Team; conf: string; division: string; row: StandingRow }

/** Standings is the only source that ties a team to its conference + division. */
export function useStandingsQuery() {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['standings', league],
    queryFn: () => fetchStandings(league),
    staleTime: 300_000,
  })
}

export function useCfbRankingsQuery() {
  const { isCfb } = useLeague()
  return useQuery({
    queryKey: ['cfb-rankings'],
    queryFn: fetchCfbRankings,
    enabled: isCfb,
    staleTime: 300_000,
  })
}

export function useTeamDirectory() {
  const q = useStandingsQuery()
  const dir = useMemo(() => {
    const m = new Map<string, TeamInfo>()
    for (const c of q.data?.conferences ?? [])
      for (const d of c.divisions)
        for (const row of d.rows) m.set(row.team.id, { team: row.team, conf: c.name, division: d.name, row })
    return m
  }, [q.data])
  return { dir, standings: q.data }
}
