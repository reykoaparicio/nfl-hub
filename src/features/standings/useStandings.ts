import { useQuery } from '@tanstack/react-query'
import { fetchStandings } from '../../api'

export const useStandings = () =>
  useQuery({ queryKey: ['standings'], queryFn: fetchStandings, staleTime: 300_000 })
