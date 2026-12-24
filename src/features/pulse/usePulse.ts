import { useQuery } from '@tanstack/react-query'
import { fetchInjuries, fetchNews, fetchTransactions } from '../../api'
import { useLeague } from '../../lib/league'

const opts = { staleTime: 5 * 60_000, refetchInterval: 10 * 60_000 }
export const useNews = () => {
  const { league } = useLeague()
  return useQuery({ queryKey: ['news', league], queryFn: () => fetchNews(undefined, undefined, league), ...opts })
}
export const useInjuries = () => {
  const { league } = useLeague()
  return useQuery({ queryKey: ['injuries', league], queryFn: () => fetchInjuries(league), ...opts })
}
export const useTransactions = () => {
  const { league } = useLeague()
  return useQuery({ queryKey: ['transactions', league], queryFn: () => fetchTransactions(league), ...opts })
}
