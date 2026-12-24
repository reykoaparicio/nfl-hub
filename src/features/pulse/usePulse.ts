import { useQuery } from '@tanstack/react-query'
import { fetchInjuries, fetchNews, fetchTransactions } from '../../api'

const opts = { staleTime: 5 * 60_000, refetchInterval: 10 * 60_000 }
export const useNews = () => useQuery({ queryKey: ['news'], queryFn: () => fetchNews(), ...opts })
export const useInjuries = () => useQuery({ queryKey: ['injuries'], queryFn: fetchInjuries, ...opts })
export const useTransactions = () => useQuery({ queryKey: ['transactions'], queryFn: fetchTransactions, ...opts })
