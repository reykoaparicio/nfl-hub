import type { Game } from '../api'
import type { TeamInfo } from '../hooks/useTeamDirectory'
import { isPrimeTime } from './format'

export type Scope =
  | { kind: 'all' }
  | { kind: 'conf'; conf: string }
  | { kind: 'div'; division: string }
  | { kind: 'prime' }
  | { kind: 'mine' }
  | { kind: 'team'; teamId: string }

export interface Filters {
  scope: Scope
  live: boolean
  network: string | null
  group: 'time' | 'division'
}

export const DEFAULT_FILTERS: Filters = { scope: { kind: 'all' }, live: false, network: null, group: 'time' }

export function applyFilters(
  games: Game[], f: Filters, dir: Map<string, TeamInfo>, followed: string[],
): Game[] {
  const sides = (g: Game) => [g.home.team.id, g.away.team.id]
  return games.filter((g) => {
    if (f.live && g.state !== 'in') return false
    if (f.network && !g.networks.includes(f.network)) return false
    const s = f.scope
    switch (s.kind) {
      case 'conf': return sides(g).some((id) => dir.get(id)?.conf === s.conf)
      case 'div': return sides(g).some((id) => dir.get(id)?.division === s.division)
      case 'prime': return isPrimeTime(g)
      case 'mine': return sides(g).some((id) => followed.includes(id))
      case 'team': return sides(g).includes(s.teamId)
      default: return true
    }
  })
}
