import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { searchPlayers } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { useFollowedTeams } from '../../lib/follow'
import { useLeague } from '../../lib/league'
import { useScoreboard } from '../scores/useScoreboard'

interface Hit { key: string; group: string; label: string; sub?: string; img?: string; icon?: string; go: () => void }

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

function parseCompareQuery(raw: string): [string, string] | null {
  const cleaned = raw.replace(/^compare\s+/i, '').trim()
  const m = cleaned.match(/^(.+?)\s+(?:vs\.?|v\.?)\s+(.+)$/i)
  if (!m) return null
  const left = m[1].trim()
  const right = m[2].trim()
  if (left.length < 2 || right.length < 2) return null
  return [left, right]
}

export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const { league, isCfb } = useLeague()
  const [q, setQ] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { dir } = useTeamDirectory()
  const { ids: followed } = useFollowedTeams()
  const board = useScoreboard()
  const term = q.trim().toLowerCase()
  const debounced = useDebounced(term, 220)
  const cmpPair = useMemo(() => parseCompareQuery(debounced), [debounced])
  const cmpLeft = cmpPair?.[0] ?? ''
  const cmpRight = cmpPair?.[1] ?? ''

  const players = useQuery({
    queryKey: ['search-players', league, debounced],
    queryFn: () => searchPlayers(debounced, league),
    enabled: !cmpPair && debounced.length >= 2,
    staleTime: 60_000,
  })
  const cmpPlayersA = useQuery({
    queryKey: ['search-players', league, cmpLeft],
    queryFn: () => searchPlayers(cmpLeft, league),
    enabled: Boolean(cmpPair && cmpLeft.length >= 2),
    staleTime: 60_000,
  })
  const cmpPlayersB = useQuery({
    queryKey: ['search-players', league, cmpRight],
    queryFn: () => searchPlayers(cmpRight, league),
    enabled: Boolean(cmpPair && cmpRight.length >= 2),
    staleTime: 60_000,
  })

  useEffect(() => {
    inputRef.current?.focus()
    const onWinKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onWinKey)
    return () => window.removeEventListener('keydown', onWinKey)
  }, [onClose])

  const hits = useMemo<Hit[]>(() => {
    const out: Hit[] = []
    const done = (fn: () => void) => () => { onClose(); fn() }
    const allGames = board.data?.games ?? []
    const weekLabel = board.data?.current.label ?? 'This Week'

    // Empty query: show instant Quick Jump commands + My Teams + Direct Game Center Jumps
    if (term.length < 1) {
      const pages: { key: string; label: string; sub: string; icon: string; to: string }[] = [
        { key: 'nav-scores', label: isCfb ? 'CFB Scores' : 'Scores', sub: 'Weekly scoreboard & Pick’em', icon: '🏈', to: '/' },
        { key: 'nav-standings', label: isCfb ? 'CFP Top 25 & Conferences' : 'Standings & Playoff Picture', sub: isCfb ? 'AP Poll, CFP & FBS standings' : 'Divisions & seeding', icon: '📊', to: '/standings' },
        { key: 'nav-leaders', label: isCfb ? 'Heisman Race & CFB Leaders' : 'MVP Race & League Leaders', sub: isCfb ? 'Top FBS stats' : 'Top NFL stats', icon: '🏆', to: '/leaders' },
        { key: 'nav-bracket', label: isCfb ? '12-Team CFP Bracket' : 'Playoff Bracket', sub: 'Interactive simulator', icon: '🗂️', to: '/bracket' },
        { key: 'nav-compare', label: 'Compare Players & Teams', sub: isCfb ? 'Tip: type "UGA vs OSU"' : 'Tip: type "Mahomes vs Allen" or "KC vs BUF"', icon: '⇄', to: '/compare' },
        { key: 'nav-games', label: isCfb ? 'CFB 11 Daily Games' : 'NFL 11 Daily Games', sub: 'Lineup, Build a Star, Grid 3×3, Guess, Higher/Lower & Career Path', icon: '🎮', to: '/games' },
        { key: 'nav-settings', label: 'Profile & Settings', sub: 'Favorite team, achievements & cloud sync', icon: '⚙️', to: '/settings' },
      ]
      for (const p of pages) {
        out.push({ key: p.key, group: 'Quick Jump', label: p.label, sub: p.sub, icon: p.icon, go: done(() => navigate(p.to)) })
      }
      for (const id of followed) {
        const t = dir.get(id)
        if (t) {
          out.push({
            key: `fav-${id}`, group: 'My Teams', label: t.team.name,
            sub: `${t.row.wins}-${t.row.losses}${t.row.ties ? `-${t.row.ties}` : ''} · ${t.division}`, img: t.team.logo,
            go: done(() => navigate(`/team/${id}`)),
          })
        }
      }
      const liveGames = allGames.filter((x) => x.state === 'in')
      for (const g of liveGames) {
        out.push({
          key: `live-${g.id}`, group: 'Live Game Center',
          label: `${g.away.team.abbr} ${g.away.score ?? 0} – ${g.home.score ?? 0} ${g.home.team.abbr}`,
          sub: `${g.statusText} · Open Game Center`, icon: '🔴',
          go: done(() => navigate(`/game/${g.id}`)),
        })
      }
      const featuredGames = allGames.filter((x) => x.state !== 'in').slice(0, 4)
      for (const g of featuredGames) {
        const scorePart = g.state === 'post' ? ` (${g.away.score ?? 0}–${g.home.score ?? 0})` : ''
        out.push({
          key: `gc-${g.id}`, group: `Game Center · ${weekLabel}`,
          label: `${g.away.team.abbr} @ ${g.home.team.abbr}${scorePart}`,
          sub: `${g.statusText} · Box Score & Plays`, img: g.home.team.logo,
          go: done(() => navigate(`/game/${g.id}`)),
        })
      }
      return out
    }

    // Direct "Compare A vs B" support (players and teams)
    const livePair = parseCompareQuery(term)
    if (livePair) {
      const [qA, qB] = livePair
      const teamsList = [...dir.values()]
      const matchTeam = (s: string) =>
        teamsList.find((t) => t.team.abbr.toLowerCase() === s)
        ?? teamsList.find((t) => `${t.team.name} ${t.team.abbr}`.toLowerCase().includes(s))

      const tA = matchTeam(qA)
      const tB = matchTeam(qB)
      if (tA && tB && tA.team.id !== tB.team.id) {
        out.push({
          key: `cmp-t-${tA.team.id}-${tB.team.id}`,
          group: 'Compare Teams',
          label: `${tA.team.name} vs ${tB.team.name}`,
          sub: 'Open Team Comparison →',
          icon: '⇄',
          go: done(() => navigate(`/compare?mode=teams&ta=${tA.team.id}&tb=${tB.team.id}`)),
        })
        const headToHead = allGames.find(
          (g) =>
            (g.away.team.id === tA.team.id && g.home.team.id === tB.team.id) ||
            (g.away.team.id === tB.team.id && g.home.team.id === tA.team.id),
        )
        if (headToHead) {
          out.push({
            key: `cmp-gc-${headToHead.id}`,
            group: 'Game Center',
            label: `${headToHead.away.team.abbr} @ ${headToHead.home.team.abbr}`,
            sub: `${headToHead.statusText} · Open Game Center →`,
            img: headToHead.home.team.logo,
            go: done(() => navigate(`/game/${headToHead.id}`)),
          })
        }
      }

      const pA = cmpPlayersA.data?.[0]
      const pB = (cmpPlayersB.data ?? []).find((p) => p.id !== pA?.id)
      if (pA && pB) {
        out.push({
          key: `cmp-p-${pA.id}-${pB.id}`,
          group: 'Compare Players',
          label: `${pA.name} vs ${pB.name}`,
          sub: `${pA.teamAbbr || pA.position} vs ${pB.teamAbbr || pB.position} · Tale of the Tape →`,
          icon: '⇄',
          go: done(() => navigate(`/compare?a=${pA.id}&b=${pB.id}`)),
        })
      }
      if (out.length > 0) return out.slice(0, 12)
    }

    // Direct Game Center search (also triggered by typing "game" or "game center")
    const wantGameCenter = term.startsWith('game') || term === 'gc'
    for (const g of allGames) {
      const hay = `${g.home.team.name} ${g.away.team.name} ${g.home.team.abbr} ${g.away.team.abbr} game center`.toLowerCase()
      if (wantGameCenter || hay.includes(term)) {
        const scorePart = g.state !== 'pre' ? ` (${g.away.score ?? 0}–${g.home.score ?? 0})` : ''
        out.push({
          key: `g${g.id}`, group: 'Game Center',
          label: `${g.away.team.abbr} @ ${g.home.team.abbr}${scorePart}`,
          sub: `${g.statusText} · Open Game Center`,
          img: g.home.team.logo,
          go: done(() => navigate(`/game/${g.id}`)),
        })
      }
    }

    for (const t of dir.values()) {
      if (`${t.team.name} ${t.team.abbr} ${t.division}`.toLowerCase().includes(term)) {
        out.push({
          key: `t${t.team.id}`, group: 'Teams', label: t.team.name,
          sub: `${t.row.wins}-${t.row.losses}${t.row.ties ? `-${t.row.ties}` : ''} · ${t.division}`, img: t.team.logo,
          go: done(() => navigate(`/team/${t.team.id}`)),
        })
      }
    }
    for (const p of players.data ?? []) {
      out.push({
        key: `p${p.id}`, group: 'Players', label: p.name,
        sub: [p.position, p.teamAbbr].filter(Boolean).join(' · '), img: p.headshot,
        go: done(() => navigate(`/player/${p.id}`)),
      })
    }
    return out.slice(0, 20)
  }, [term, dir, followed, board.data, players.data, cmpPlayersA.data, cmpPlayersB.data, isCfb, navigate, onClose])

  const activeIdx = Math.min(cursor, Math.max(0, hits.length - 1))
  const isSearching = players.isFetching || cmpPlayersA.isFetching || cmpPlayersB.isFetching

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('.hit.on')
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIdx, hits.length])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, Math.max(0, hits.length - 1))) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)) }
    else if (e.key === 'Enter' && hits[activeIdx]) { e.preventDefault(); hits[activeIdx].go() }
  }

  let lastGroup = ''
  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <input
          ref={inputRef}
          value={q}
          placeholder={
            isCfb
              ? "Jump to Game Center, 'Arch Manning vs Jeremiah Smith', schools, players…"
              : "Jump to Game Center, 'Mahomes vs Allen', teams, players…"
          }
          onChange={(e) => { setQ(e.target.value); setCursor(0) }}
        />
        <div className="palette-results" ref={listRef}>
          {term && hits.length === 0 && !isSearching && <p className="hint">No results. Try “Mahomes vs Allen” or a team name.</p>}
          {hits.map((h, i) => {
            const header = h.group !== lastGroup ? <h4 key={`h-${h.group}`}>{h.group}</h4> : null
            lastGroup = h.group
            return (
              <div key={h.key}>
                {header}
                <button
                  type="button"
                  className={`hit ${i === activeIdx ? 'on' : ''}`}
                  onMouseEnter={() => setCursor(i)}
                  onClick={h.go}
                >
                  {h.img
                    ? <img src={h.img} alt="" width={24} height={24} className="hit-img" referrerPolicy="no-referrer" />
                    : h.icon
                      ? <span className="hit-icon" aria-hidden="true">{h.icon}</span>
                      : <span className="noimg" />}
                  <b>{h.label}</b><small>{h.sub}</small>
                </button>
              </div>
            )
          })}
          {isSearching && <p className="hint">{cmpPair ? 'Matching comparison…' : 'Searching players…'}</p>}
        </div>
        <div className="palette-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>A vs B</kbd> compare</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
