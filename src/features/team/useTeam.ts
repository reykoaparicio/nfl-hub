import { useQuery } from '@tanstack/react-query'
import { fetchInjuries, fetchNews, fetchRoster, fetchSchedule } from '../../api'

export const useSchedule = (id: string) =>
  useQuery({
    queryKey: ['schedule', id],
    queryFn: () => fetchSchedule(id),
    refetchInterval: 120_000,
  })

export const useRoster = (id: string) =>
  useQuery({ queryKey: ['roster', id], queryFn: () => fetchRoster(id), staleTime: 600_000 })

export const useTeamNews = (id: string) =>
  useQuery({ queryKey: ['news', id], queryFn: () => fetchNews(id), staleTime: 300_000 })

export const useTeamInjuries = (id: string) =>
  useQuery({
    queryKey: ['injuries'], // shared with the league feed; filtered per team below
    queryFn: fetchInjuries,
    staleTime: 300_000,
    select: (all) => all.filter((i) => i.teamId === id),
  })
