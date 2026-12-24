import { useQuery } from '@tanstack/react-query'
import { fetchScoreboard, type WeekRef } from '../../api'
import { useLeague } from '../../lib/league'

const LIVE_POLL_MS = 20_000
const IDLE_POLL_MS = 120_000

export const useScoreboard = (week?: WeekRef) => {
  const { league } = useLeague()
  return useQuery({
    queryKey: ['scoreboard', league, week?.seasonType, week?.week],
    queryFn: () => fetchScoreboard(week, league),
    refetchInterval: (q) =>
      q.state.data?.games.some((g) => g.state === 'in') ? LIVE_POLL_MS : IDLE_POLL_MS,
  })
}
