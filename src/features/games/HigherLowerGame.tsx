import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchLeaders, type LeaderCategory, type LeaderEntry } from '../../api'
import Tabs from '../../components/Tabs'
import { readableColor } from '../../lib/color'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { todayKey, useGamesStats } from './gameData'

type Group = 'all' | LeaderCategory['group']
const GROUPS: { id: Group; label: string }[] = [
  { id: 'all', label: 'All stats' },
  { id: 'passing', label: 'Passing' },
  { id: 'rushing', label: 'Rushing' },
  { id: 'receiving', label: 'Receiving' },
  { id: 'defense', label: 'Defense' },
]

interface Round {
  cat: LeaderCategory
  left: LeaderEntry
  right: LeaderEntry
}

function makeRound(cats: LeaderCategory[], prevKey?: string): Round | null {
  const valid = cats.filter((c) => c.leaders.length >= 2)
  if (valid.length === 0) return null

  for (let attempt = 0; attempt < 25; attempt++) {
    const cat = valid[Math.floor(Math.random() * valid.length)]
    const i = Math.floor(Math.random() * cat.leaders.length)
    let j = Math.floor(Math.random() * cat.leaders.length)
    if (j === i) j = (i + 1) % cat.leaders.length
    const left = cat.leaders[i]
    const right = cat.leaders[j]
    const pairKey = `${cat.name}:${left.id}:${right.id}`
    if (left.id !== right.id && left.value !== right.value && pairKey !== prevKey) {
      return { cat, left, right }
    }
  }
  const cat = valid[0]
  return { cat, left: cat.leaders[0], right: cat.leaders[1] }
}

export default function HigherLowerGame() {
  const { league, isCfb } = useLeague()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()
  const [group, setGroup] = useState<Group>('all')
  const [streak, setStreak] = useState(0)
  const [phase, setPhase] = useState<'play' | 'right' | 'wrong'>('play')
  const [customRound, setCustomRound] = useState<{ group: Group; round: Round } | null>(null)

  const leadersQ = useQuery({
    queryKey: ['leaders', league],
    queryFn: () => fetchLeaders(league),
    staleTime: 300_000,
  })

  const filteredCats = useMemo(() => {
    const all = leadersQ.data ?? []
    return group === 'all' ? all : all.filter((c) => c.group === group)
  }, [leadersQ.data, group])

  const defaultRound = useMemo(() => makeRound(filteredCats), [filteredCats])
  const round = customRound && customRound.group === group ? customRound.round : defaultRound

  const nextRound = useCallback(() => {
    const prevKey = round ? `${round.cat.name}:${round.left.id}:${round.right.id}` : undefined
    const r = makeRound(filteredCats, prevKey)
    if (r) setCustomRound({ group, round: r })
    setPhase('play')
  }, [filteredCats, group, round])

  const changeGroup = (next: Group) => {
    setGroup(next)
    setStreak(0)
    setPhase('play')
    setCustomRound(null)
  }

  const guess = useCallback(
    (choice: 'higher' | 'lower') => {
      if (!round || phase !== 'play') return
      const isHigher = round.right.value >= round.left.value
      const correct = (choice === 'higher' && isHigher) || (choice === 'lower' && !isHigher)
      if (correct) {
        const nextStreak = streak + 1
        setStreak(nextStreak)
        setPhase('right')
        updateStats({
          hlDailyDone: todayKey(),
          ...(nextStreak > stats.hlBest ? { hlBest: nextStreak } : {}),
        })
        if (nextStreak >= 5) unlockAchievement(user?.uid, 'hl_streak5')
        if (nextStreak >= 10) unlockAchievement(user?.uid, 'hl_streak10')
        if (nextStreak >= 15) unlockAchievement(user?.uid, 'hl_streak15')
      } else {
        setPhase('wrong')
        if (stats.hlDailyDone !== todayKey()) {
          updateStats({ hlDailyDone: todayKey() })
        }
      }
    },
    [round, phase, streak, stats.hlBest, stats.hlDailyDone, updateStats, user?.uid],
  )

  // Auto-advance after a correct reveal
  useEffect(() => {
    if (phase !== 'right') return
    const id = window.setTimeout(() => nextRound(), 1150)
    return () => window.clearTimeout(id)
  }, [phase, nextRound])

  // Keyboard shortcuts: ArrowUp/H = Higher, ArrowDown/L = Lower, Enter = Play again
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || document.querySelector('[role="dialog"]')) return
      const k = e.key.toLowerCase()
      if (phase === 'play') {
        if (e.key === 'ArrowUp' || k === 'h') { e.preventDefault(); guess('higher') }
        else if (e.key === 'ArrowDown' || k === 'l') { e.preventDefault(); guess('lower') }
      } else if (phase === 'wrong' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        setStreak(0)
        nextRound()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, guess, nextRound])

  if (leadersQ.isLoading || !round) {
    return <p className="msg">Loading live {isCfb ? 'CFB' : 'NFL'} stat leaders…</p>
  }

  const colorL = readableColor(round.left.team.color)
  const colorR = readableColor(round.right.team.color)

  return (
    <div className="g-shell">
      <div className="g-toolbar">
        <Tabs tabs={GROUPS} value={group} onChange={changeGroup} />
        <div className="g-hud">
          <span className="g-pill">Streak: <b className="num pk-w">{streak}</b></span>
          <span className="g-pill">Best: <b className="num">{stats.hlBest}</b></span>
        </div>
      </div>

      <div className="card hl-stage">
        <div className="hl-cat-bar">
          <span>{isCfb ? 'CFB SEASON STAT SHOWDOWN' : 'SEASON STAT SHOWDOWN'}</span>
          <b>{round.cat.title}</b>
        </div>

        <div className="hl-arena">
          <div
            className="hl-card"
            style={{ background: `radial-gradient(circle at 50% 0%, ${colorL}38, transparent 62%), var(--bg)`, borderColor: `${colorL}55` }}
          >
            <div className="hl-avatar-lg">
              <Avatar name={round.left.name} jersey={round.left.jersey} headshot={round.left.headshot} teamColor={colorL} />
            </div>
            <h3>{round.left.name}</h3>
            <small className="hl-team">
              {round.left.team.logo && <img src={round.left.team.logo} alt="" width={16} height={16} />}
              {[round.left.team.abbr, round.left.position].filter(Boolean).join(' · ')}
            </small>
            <div className="hl-stat-box">
              <span className="hl-val num">{round.left.displayValue}</span>
              <small>{round.cat.title}</small>
            </div>
          </div>

          <div className={`hl-vs ${phase}`}>
            {phase === 'right' ? '✓' : phase === 'wrong' ? '✗' : 'VS'}
          </div>

          <div
            className={`hl-card ${phase === 'right' ? 'hl-ok' : ''} ${phase === 'wrong' ? 'hl-bad' : ''}`}
            style={{ background: `radial-gradient(circle at 50% 0%, ${colorR}38, transparent 62%), var(--bg)`, borderColor: `${colorR}55` }}
          >
            <div className="hl-avatar-lg">
              <Avatar name={round.right.name} jersey={round.right.jersey} headshot={round.right.headshot} teamColor={colorR} />
            </div>
            <h3>{round.right.name}</h3>
            <small className="hl-team">
              {round.right.team.logo && <img src={round.right.team.logo} alt="" width={16} height={16} />}
              {[round.right.team.abbr, round.right.position].filter(Boolean).join(' · ')}
            </small>

            {phase === 'play' ? (
              <div className="hl-actions">
                <button type="button" className="hl-btn up" onClick={() => guess('higher')}>
                  ▲ Higher
                </button>
                <button type="button" className="hl-btn down" onClick={() => guess('lower')}>
                  ▼ Lower
                </button>
                <small className="hl-hint">than {round.left.name} ({round.left.displayValue})</small>
              </div>
            ) : (
              <div className="hl-stat-box">
                <span className={`hl-val num ${phase === 'right' ? 'pk-w' : 'pk-l'}`}>
                  {round.right.displayValue}
                </span>
                <small>{round.cat.title}</small>
              </div>
            )}
          </div>
        </div>

        {phase === 'wrong' && (
          <div className="hl-gameover">
            <span>Streak ended at <b>{streak}</b>! {round.right.name} has <b>{round.right.displayValue}</b> {round.cat.title.toLowerCase()}.</span>
            <button
              type="button"
              className="signin-btn"
              onClick={() => {
                setStreak(0)
                nextRound()
              }}
            >
              Play again
            </button>
          </div>
        )}
      </div>

      <p className="hl-kbd-tip">Tip: Press <kbd>↑</kbd> / <kbd>H</kbd> for Higher or <kbd>↓</kbd> / <kbd>L</kbd> for Lower.</p>
    </div>
  )
}
