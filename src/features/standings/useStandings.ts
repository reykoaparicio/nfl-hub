import { useQuery } from '@tanstack/react-query'
import { fetchStandings } from '../../api'
import { useLeague } from '../../lib/league'

export const useStandings = () => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['standings', league],
    queryFn: () => fetchStandings(league),
    staleTime: 300_000,
  })
}
