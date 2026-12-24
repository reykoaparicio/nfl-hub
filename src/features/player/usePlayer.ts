import { useQuery } from '@tanstack/react-query'
import { fetchGameLog, fetchPlayer, fetchPlayerStats } from '../../api'
import { useLeague } from '../../lib/league'

const opts = { staleTime: 300_000 }
export const usePlayer = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['player', league, id],
    queryFn: () => fetchPlayer(id, league),
    enabled: Boolean(id),
    ...opts,
  })
}
export const useGameLog = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['gamelog', league, id],
    queryFn: () => fetchGameLog(id, league),
    enabled: Boolean(id),
    ...opts,
  })
}
export const usePlayerStats = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['playerstats', league, id],
    queryFn: () => fetchPlayerStats(id, league),
    enabled: Boolean(id),
    ...opts,
  })
}
