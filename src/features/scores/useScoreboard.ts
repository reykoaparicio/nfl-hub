import { useQuery } from '@tanstack/react-query'
import { fetchScoreboard, type WeekRef } from '../../api'

const LIVE_POLL_MS = 20_000
const IDLE_POLL_MS = 120_000

export const useScoreboard = (week?: WeekRef) =>
  useQuery({
    queryKey: ['scoreboard', week?.seasonType, week?.week],
    queryFn: () => fetchScoreboard(week),
    refetchInterval: (q) =>
      q.state.data?.games.some((g) => g.state === 'in') ? LIVE_POLL_MS : IDLE_POLL_MS,
  })
