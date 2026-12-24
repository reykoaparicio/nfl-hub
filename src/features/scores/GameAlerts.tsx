import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Game } from '../../api'
import { useFollowedTeams } from '../../lib/follow'
import { useScoreboard } from './useScoreboard'

interface AlertItem {
  id: string
  gameId: string
  kind: 'score' | 'redzone' | 'final'
  title: string
  detail: string
  logo: string
}

interface Snap {
  state: Game['state']
  away: number
  home: number
  redZone: boolean
}

export default function GameAlerts() {
  const board = useScoreboard()
  const { ids: followed } = useFollowedTeams()
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const prevRef = useRef<Map<string, Snap> | null>(null)
  const timersRef = useRef<Map<string, number>>(new Map())

  const dismiss = (id: string) => {
    const t = timersRef.current.get(id)
    if (t != null) {
      window.clearTimeout(t)
      timersRef.current.delete(id)
    }
    setAlerts((cur) => cur.filter((a) => a.id !== id))
  }

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const id of timers.values()) window.clearTimeout(id)
      timers.clear()
    }
  }, [])

  useEffect(() => {
    const games = board.data?.games
    if (!games) return

    const nextMap = new Map<string, Snap>()
    for (const g of games) {
      nextMap.set(g.id, {
        state: g.state,
        away: g.away.score ?? 0,
        home: g.home.score ?? 0,
        redZone: Boolean(g.situation?.redZone),
      })
    }

    // Never fire alerts on initial hydration — only on live transitions.
    if (!prevRef.current) {
      prevRef.current = nextMap
      return
    }

    const prev = prevRef.current
    prevRef.current = nextMap

    if (followed.length === 0) return
    const followSet = new Set(followed)
    const fresh: AlertItem[] = []

    for (const g of games) {
      const involvesFollowed = followSet.has(g.away.team.id) || followSet.has(g.home.team.id)
      if (!involvesFollowed) continue
      const old = prev.get(g.id)
      if (!old) continue

      const awayScore = g.away.score ?? 0
      const homeScore = g.home.score ?? 0
      const rz = Boolean(g.situation?.redZone)
      const featured = followSet.has(g.home.team.id) ? g.home.team : g.away.team

      if (old.state !== 'post' && g.state === 'post') {
        fresh.push({
          id: `${g.id}-final-${Date.now()}`,
          gameId: g.id,
          kind: 'final',
          title: `Final · ${g.away.team.abbr} ${awayScore} – ${homeScore} ${g.home.team.abbr}`,
          detail: g.home.winner ? `${g.home.team.name} win` : g.away.winner ? `${g.away.team.name} win` : 'Final score',
          logo: featured.logo,
        })
      } else if (g.state === 'in' && (awayScore > old.away || homeScore > old.home)) {
        const scorer = awayScore > old.away ? g.away.team : g.home.team
        fresh.push({
          id: `${g.id}-score-${awayScore}-${homeScore}`,
          gameId: g.id,
          kind: 'score',
          title: `${scorer.abbr} scored!`,
          detail: `${g.away.team.abbr} ${awayScore} – ${homeScore} ${g.home.team.abbr} · ${g.statusText}`,
          logo: scorer.logo,
        })
      } else if (g.state === 'in' && !old.redZone && rz) {
        const poss = g.situation?.possessionTeamId === g.home.team.id ? g.home.team : g.away.team
        fresh.push({
          id: `${g.id}-rz-${Date.now()}`,
          gameId: g.id,
          kind: 'redzone',
          title: `Red Zone · ${poss.abbr}`,
          detail: g.situation?.downDistance || `${g.away.team.abbr} ${awayScore} – ${homeScore} ${g.home.team.abbr}`,
          logo: poss.logo,
        })
      }
    }

    if (fresh.length === 0) return

    const addKey = `add-${Date.now()}-${Math.random()}`
    const addTimer = window.setTimeout(() => {
      timersRef.current.delete(addKey)
      setAlerts((cur) => [...fresh, ...cur].slice(0, 4))
    }, 0)
    timersRef.current.set(addKey, addTimer)

    for (const item of fresh) {
      const existing = timersRef.current.get(item.id)
      if (existing != null) window.clearTimeout(existing)
      const id = window.setTimeout(() => {
        timersRef.current.delete(item.id)
        setAlerts((cur) => cur.filter((a) => a.id !== item.id))
      }, 8500)
      timersRef.current.set(item.id, id)
    }
  }, [board.data, followed])

  if (alerts.length === 0) return null

  return (
    <div className="toast-stack" aria-live="polite" aria-label="Live game alerts">
      {alerts.map((a) => (
        <div key={a.id} className={`toast toast-${a.kind}`}>
          <Link to={`/game/${a.gameId}`} className="toast-body" onClick={() => dismiss(a.id)}>
            <img src={a.logo} alt="" width={24} height={24} />
            <div>
              <b>{a.title}</b>
              <small>{a.detail}</small>
            </div>
          </Link>
          <button
            type="button"
            className="toast-x"
            aria-label="Dismiss alert"
            onClick={() => dismiss(a.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
