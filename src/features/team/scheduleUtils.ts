import type { ScheduleItem } from '../../api'

export interface Result {
  item: ScheduleItem
  us: 'home' | 'away'
  outcome: 'W' | 'L' | 'T' | null
  score: string
}

export function toResult(item: ScheduleItem, teamId: string): Result {
  const g = item.game
  const us = g.home.team.id === teamId ? 'home' : 'away'
  const them = us === 'home' ? 'away' : 'home'
  const ours = g[us]
  const theirs = g[them]
  let outcome: Result['outcome'] = null
  if (g.state === 'post' && ours.score != null && theirs.score != null) {
    outcome = ours.score > theirs.score ? 'W' : ours.score < theirs.score ? 'L' : 'T'
  }
  const score = g.state === 'pre' ? '' : `${ours.score ?? 0}–${theirs.score ?? 0}`
  return { item, us, outcome, score }
}
