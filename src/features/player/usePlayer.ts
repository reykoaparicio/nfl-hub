import { useQuery } from '@tanstack/react-query'
import { fetchGameLog, fetchPlayer, fetchPlayerStats } from '../../api'

const opts = { staleTime: 300_000 }
export const usePlayer = (id: string) =>
  useQuery({ queryKey: ['player', id], queryFn: () => fetchPlayer(id), enabled: Boolean(id), ...opts })
export const useGameLog = (id: string) =>
  useQuery({ queryKey: ['gamelog', id], queryFn: () => fetchGameLog(id), enabled: Boolean(id), ...opts })
export const usePlayerStats = (id: string) =>
  useQuery({ queryKey: ['playerstats', id], queryFn: () => fetchPlayerStats(id), enabled: Boolean(id), ...opts })
