import { useQuery } from '@tanstack/react-query'
import { fetchGame } from '../../api'
import { useLeague } from '../../lib/league'

export const useGame = (id: string) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['game', league, id],
    queryFn: () => fetchGame(id, league),
    refetchInterval: (q) => (q.state.data?.game.state === 'in' ? 15_000 : false),
  })
}
