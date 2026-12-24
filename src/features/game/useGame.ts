import { useQuery } from '@tanstack/react-query'
import { fetchGame } from '../../api'

export const useGame = (id: string) =>
  useQuery({
    queryKey: ['game', id],
    queryFn: () => fetchGame(id),
    refetchInterval: (q) => (q.state.data?.game.state === 'in' ? 15_000 : false),
  })
