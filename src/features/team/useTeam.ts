import { useQuery } from '@tanstack/react-query'
import { fetchInjuries, fetchNews, fetchRoster, fetchSchedule } from '../../api'
import { useLeague } from '../../lib/league'

export const useSchedule = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['schedule', league, id],
    queryFn: () => fetchSchedule(id, league),
    refetchInterval: 120_000,
  })
}

export const useRoster = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['roster', league, id],
    queryFn: () => fetchRoster(id, league),
    staleTime: 600_000,
  })
}

export const useTeamNews = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['news', league, id],
    queryFn: () => fetchNews(id, undefined, league),
    staleTime: 300_000,
  })
}

export const useTeamInjuries = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['injuries', league], // shared with the league feed; filtered per team below
    queryFn: () => fetchInjuries(league),
    staleTime: 300_000,
    select: (all) => all.filter((i) => i.teamId === id),
  })
}
