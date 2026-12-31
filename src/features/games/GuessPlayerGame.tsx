import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchLeaders, fetchPlayer, searchPlayers, type LeaderEntry, type PlayerProfile } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import { readableColor } from '../../lib/color'
import Avatar from '../game/Avatar'
import { CFB_ACTIVE_GUESS_STARS, CFB_POWERHOUSE_IDS } from './cfbData'
import {
  DIFFICULTY_LABEL,
  copyShareText,
  createRng,
  positionSide,
  todayKey,
  useGamesStats,
  type Difficulty,
} from './gameData'
import DifficultySelector, { type DifficultyOption } from './DifficultySelector'

const GUESS_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Rookie Tier',
    headline: '8 Tries',
    bullets: ['Top-5 offense stars only', 'Photo hint unlocked early', 'College hint unlocked early'],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'Pro Tier',
    headline: '6 Tries',
    bullets: ['All top-10 NFL stat leaders', 'Photo silhouette available', 'College hint after 3 tries'],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Hall of Fame',
    headline: '4 Tries',
    bullets: ['Offense + Defense deep pool', 'No photo silhouette hint', 'Pure clue-tile deduction'],
  },
]

const CFB_GUESS_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Freshman Tier',
    headline: '8 Tries',
    bullets: ['Top 2026 Power-4 & Heisman stars', 'Photo hint unlocked early', 'Hometown hint unlocked early'],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'All-Conf Tier',
    headline: '6 Tries',
    bullets: ['Current 2026 Power-4 stars & FBS leaders', 'Photo silhouette available', 'Hometown hint after 3 tries'],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Heisman Tier',
    headline: '4 Tries',
    bullets: ['Full FBS offense + defense pool', 'No photo silhouette hint', 'Pure clue-tile deduction'],
  },
]

const maxGuessesForDiff = (d: Difficulty) => (d === 'easy' ? 8 : d === 'hard' ? 4 : 6)

function classRank(exp?: string): { num?: number; short: string } {
  const s = (exp ?? '').toLowerCase()
  if (s.includes('freshman') || s === 'fr') return { num: 1, short: 'FR' }
  if (s.includes('sophomore') || s === 'so') return { num: 2, short: 'SO' }
  if (s.includes('junior') || s === 'jr') return { num: 3, short: 'JR' }
  if (s.includes('senior') || s.includes('grad') || s === 'sr') return { num: 4, short: 'SR' }
  return { num: undefined, short: '—' }
}

type Match = 'hit' | 'close' | 'miss'

interface ClueRow {
  profile: PlayerProfile
  teamMatch: Match
  divLabel: string
  divMatch: Match
  posMatch: Match
  ageMatch: Match
  ageArrow: '' | '↑' | '↓'
  numMatch: Match
  numArrow: '' | '↑' | '↓'
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return v
}

function numDiff(guess: number | undefined, target: number | undefined, closeWithin: number): { match: Match; arrow: '' | '↑' | '↓' } {
  if (guess == null || target == null || Number.isNaN(guess) || Number.isNaN(target)) {
    return { match: 'miss', arrow: '' }
  }
  if (guess === target) return { match: 'hit', arrow: '' }
  const arrow: '↑' | '↓' = target > guess ? '↑' : '↓'
  return { match: Math.abs(target - guess) <= closeWithin ? 'close' : 'miss', arrow }
}

const emojiFor = (m: Match) => (m === 'hit' ? '🟩' : m === 'close' ? '🟨' : '⬜')

export default function GuessPlayerGame() {
  const { league, isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [mode, setMode] = useState<'daily' | 'endless'>('daily')
  const [nonce, setNonce] = useState(0)
  const [q, setQ] = useState('')
  const [guesses, setGuesses] = useState<ClueRow[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [showSilhouette, setShowSilhouette] = useState(false)
  const [showCollege, setShowCollege] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const [copied, setCopied] = useState(false)

  const today = todayKey()
  const activeDiff: Difficulty = difficulty ?? 'medium'
  const maxGuesses = maxGuessesForDiff(activeDiff)
  const debounced = useDebounced(q.trim(), 180)

  const leadersQ = useQuery({
    queryKey: ['leaders', league],
    queryFn: () => fetchLeaders(league),
    staleTime: 300_000,
  })

  // Full deduplicated pool (used for autocomplete suggestions on all difficulties)
  const fullPool = useMemo<LeaderEntry[]>(() => {
    const seen = new Map<string, LeaderEntry>()
    if (isCfb) {
      for (const s of CFB_ACTIVE_GUESS_STARS) {
        const t = dir.get(s.teamId)?.team
        seen.set(s.id, {
          id: s.id,
          name: s.name,
          jersey: '',
          position: s.position,
          headshot: s.headshot,
          displayValue: '',
          value: 0,
          team: t ?? { id: s.teamId, abbr: s.teamAbbr, name: s.teamAbbr, logo: '', color: '#555' },
        })
      }
    }
    for (const cat of leadersQ.data ?? []) {
      for (const l of cat.leaders) {
        if (l.id && l.name && !seen.has(l.id)) seen.set(l.id, l)
      }
    }
    return [...seen.values()].sort((a, b) => a.id.localeCompare(b.id))
  }, [leadersQ.data, isCfb, dir])

  // Target pool filtered by difficulty (prefer players with official headshots for photo silhouette & reveal)
  const pool = useMemo<LeaderEntry[]>(() => {
    const cats = leadersQ.data ?? []
    if (isCfb) {
      const starEntries = CFB_ACTIVE_GUESS_STARS.map<LeaderEntry>((s) => {
        const t = dir.get(s.teamId)?.team
        return {
          id: s.id,
          name: s.name,
          jersey: '',
          position: s.position,
          headshot: s.headshot,
          displayValue: '',
          value: 0,
          team: t ?? { id: s.teamId, abbr: s.teamAbbr, name: s.teamAbbr, logo: '', color: '#555' },
        }
      })
      if (activeDiff === 'easy') {
        // Easy CFB: recognizable current 2026 Power-4 & Heisman offensive stars
        return starEntries.filter((_, i) => !CFB_ACTIVE_GUESS_STARS[i].isDefense)
      }
      if (activeDiff === 'medium') {
        // Medium CFB: all 50 verified 2026 Power-4 stars + Powerhouse FBS leaders
        const seen = new Map<string, LeaderEntry>(starEntries.map((e) => [e.id, e]))
        for (const cat of cats) {
          for (const l of cat.leaders.slice(0, 12)) {
            if (l.id && l.headshot && CFB_POWERHOUSE_IDS.has(l.team.id) && !seen.has(l.id)) {
              seen.set(l.id, l)
            }
          }
        }
        return [...seen.values()].sort((a, b) => a.id.localeCompare(b.id))
      }
      // Hard CFB: full 2026 active FBS leaders + Power-4 stars
      const withPhoto = fullPool.filter((l) => Boolean(l.headshot))
      return withPhoto.length >= 6 ? withPhoto : fullPool
    }

    let raw: LeaderEntry[]
    if (activeDiff === 'easy') {
      const seen = new Map<string, LeaderEntry>()
      for (const cat of cats) {
        if (cat.group === 'defense') continue
        for (const l of cat.leaders.slice(0, 5)) {
          if (l.id && l.name && !seen.has(l.id)) seen.set(l.id, l)
        }
      }
      const out = [...seen.values()].sort((a, b) => a.id.localeCompare(b.id))
      raw = out.length > 0 ? out : fullPool
    } else {
      raw = fullPool
    }
    const withPhoto = raw.filter((l) => Boolean(l.headshot))
    return withPhoto.length >= 6 ? withPhoto : raw
  }, [leadersQ.data, activeDiff, fullPool, isCfb, dir])

  const targetEntry = useMemo(() => {
    if (pool.length === 0) return null
    const seed = mode === 'daily' ? `${league}guess-${today}-${activeDiff}` : `${league}guess-free-${activeDiff}-${nonce}`
    const rng = createRng(seed)
    return pool[Math.floor(rng() * pool.length)]
  }, [pool, mode, league, today, activeDiff, nonce])

  const targetQ = useQuery({
    queryKey: ['player', league, targetEntry?.id ?? ''],
    queryFn: () => fetchPlayer(targetEntry!.id, league),
    enabled: Boolean(targetEntry?.id),
    staleTime: 600_000,
  })

  const searchQ = useQuery({
    queryKey: ['guess-search', league, debounced],
    queryFn: () => searchPlayers(debounced, league),
    enabled: debounced.length >= 2,
    staleTime: 60_000,
  })

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.profile.id)), [guesses])

  const suggestions = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (term.length < 2) return []
    const out: { id: string; name: string; pos: string; teamAbbr: string; headshot?: string }[] = []
    const seen = new Set<string>()

    for (const p of fullPool) {
      if (guessedIds.has(p.id)) continue
      if (p.name.toLowerCase().includes(term)) {
        seen.add(p.id)
        out.push({ id: p.id, name: p.name, pos: p.position, teamAbbr: p.team.abbr, headshot: p.headshot })
      }
      if (out.length >= 6) break
    }
    for (const p of searchQ.data ?? []) {
      if (seen.has(p.id) || guessedIds.has(p.id)) continue
      seen.add(p.id)
      out.push({ id: p.id, name: p.name, pos: p.position, teamAbbr: p.teamAbbr, headshot: p.headshot })
      if (out.length >= 8) break
    }
    return out
  }, [q, fullPool, searchQ.data, guessedIds])

  const target = targetQ.data
  const won = Boolean(target && guesses.some((g) => g.profile.id === target.id))
  const lost = !won && (guesses.length >= maxGuesses || gaveUp)
  const finished = won || lost

  const startWithDifficulty = (nextDiff: Difficulty) => {
    setDifficulty(nextDiff)
    setQ('')
    setGuesses([])
    setShowSilhouette(false)
    setShowCollege(false)
    setGaveUp(false)
    setCopied(false)
  }

  const reset = (nextMode: 'daily' | 'endless', bump = false) => {
    setMode(nextMode)
    if (bump) setNonce((n) => n + 1)
    setQ('')
    setGuesses([])
    setShowSilhouette(false)
    setShowCollege(false)
    setGaveUp(false)
    setCopied(false)
  }

  const submitGuess = async (playerId: string) => {
    if (!target || submitting || finished || guessedIds.has(playerId)) return
    setSubmitting(true)
    setQ('')
    try {
      const p = await fetchPlayer(playerId, league)
      const gInfo = p.team?.id ? dir.get(p.team.id) : undefined
      const tInfo = target.team?.id ? dir.get(target.team.id) : undefined

      const teamMatch: Match = p.team?.id && target.team?.id && p.team.id === target.team.id ? 'hit' : 'miss'
      const divMatch: Match = gInfo && tInfo
        ? gInfo.division === tInfo.division
          ? 'hit'
          : gInfo.conf === tInfo.conf
            ? 'close'
            : 'miss'
        : 'miss'

      const posMatch: Match = p.position.toUpperCase() === target.position.toUpperCase()
        ? 'hit'
        : positionSide(p.position) === positionSide(target.position)
          ? 'close'
          : 'miss'

      const ageRes = isCfb
        ? numDiff(classRank(p.experience).num, classRank(target.experience).num, 1)
        : numDiff(p.age, target.age, 2)
      const gNum = p.jersey ? Number(p.jersey) : undefined
      const tNum = target.jersey ? Number(target.jersey) : undefined
      const numRes = numDiff(gNum, tNum, 5)

      const row: ClueRow = {
        profile: p,
        teamMatch,
        divLabel: gInfo?.division ?? '—',
        divMatch,
        posMatch,
        ageMatch: ageRes.match,
        ageArrow: ageRes.arrow,
        numMatch: numRes.match,
        numArrow: numRes.arrow,
      }
      const next = [row, ...guesses]
      setGuesses(next)

      if (p.id === target.id) {
        unlockAchievement(user?.uid, 'guess_win')
        if (next.length <= 3) unlockAchievement(user?.uid, 'guess_sniper', `Solved in ${next.length} ${next.length === 1 ? 'guess' : 'guesses'}`)
        if (next.length === 1) unlockAchievement(user?.uid, 'guess_first', `Nailed ${target.name} on Guess #1!`)
        if (difficulty === 'hard') unlockAchievement(user?.uid, 'guess_hard')
        if (mode === 'daily' && stats.guessDailyDone !== today) {
          updateStats({ guessDailyDone: today, guessStreak: stats.guessStreak + 1 })
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleShare = async () => {
    const lines = [...guesses]
      .reverse()
      .map((g) => `${emojiFor(g.teamMatch)}${emojiFor(g.divMatch)}${emojiFor(g.posMatch)}${emojiFor(g.ageMatch)}${emojiFor(g.numMatch)}`)
    const header = mode === 'daily'
      ? `${isCfb ? 'CFBHub' : 'NFLHub'} Guess the Player (${DIFFICULTY_LABEL[activeDiff]}) · ${today}`
      : `${isCfb ? 'CFBHub' : 'NFLHub'} Guess the Player (${DIFFICULTY_LABEL[activeDiff]})`
    const score = won ? `${guesses.length}/${maxGuesses}` : `X/${maxGuesses}`
    const ok = await copyShareText(`${header}\n${score}\n${lines.join('\n')}`)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!difficulty) {
    return (
      <DifficultySelector
        title={isCfb ? 'Guess the CFB Player' : 'Guess the Player'}
        subtitle={
          isCfb
            ? 'Crack the mystery 2026 college football star using school, conference, position, class, and jersey clues.'
            : 'Crack the mystery NFL star using team, division, position, age, and jersey clues.'
        }
        options={isCfb ? CFB_GUESS_DIFF_OPTIONS : GUESS_DIFF_OPTIONS}
        onSelect={startWithDifficulty}
      />
    )
  }

  if (leadersQ.isLoading || targetQ.isLoading || !target) {
    return <p className="msg">Scouting today’s mystery {isCfb ? 'CFB' : 'NFL'} star…</p>
  }

  const targetColor = readableColor(target.team?.color ?? '#2ee59d')
  const canPhotoHint = activeDiff !== 'hard'
  const canCollegeHint = activeDiff === 'easy' || (activeDiff === 'medium' && guesses.length >= 3)

  return (
    <div className="g-shell">
      <div className="g-toolbar">
        <div className="seg">
          <button type="button" className={mode === 'daily' ? 'on' : ''} onClick={() => reset('daily')}>
            Daily ({today})
          </button>
          <button type="button" className={mode === 'endless' ? 'on' : ''} onClick={() => reset('endless', true)}>
            Unlimited
          </button>
        </div>

        <div className="g-hud">
          <button
            type="button"
            className={`diff-pill diff-${activeDiff}`}
            title="Change difficulty"
            onClick={() => setDifficulty(null)}
          >
            {DIFFICULTY_LABEL[activeDiff]} ▾
          </button>
          <span className="g-pill">Guesses: <b className="num">{guesses.length}/{maxGuesses}</b></span>
          {stats.guessStreak > 0 && (
            <span className="g-pill">Daily streak: <b className="num">{stats.guessStreak}</b></span>
          )}
          {!finished ? (
            <>
              {canPhotoHint && (
                <button
                  type="button"
                  className="prof-outline-btn gp-hint-toggle"
                  onClick={() => setShowSilhouette((s) => !s)}
                >
                  <span className="gp-q-dot" aria-hidden="true">?</span>
                  {showSilhouette ? 'Hide silhouette' : 'Photo hint'}
                </button>
              )}
              {canCollegeHint && !showCollege && (
                <button type="button" className="prof-outline-btn" onClick={() => setShowCollege(true)}>
                  {isCfb ? 'Hometown hint' : 'College hint'}
                </button>
              )}
              <button type="button" className="prof-outline-btn g-danger-btn" onClick={() => setGaveUp(true)}>Give up</button>
            </>
          ) : (
            <>
              <button type="button" className="prof-outline-btn" onClick={handleShare}>
                {copied ? '✓ Copied!' : 'Share result'}
              </button>
              <button type="button" className="signin-btn" onClick={() => reset('endless', true)}>
                Next player
              </button>
            </>
          )}
        </div>
      </div>

      {/* Always-visible Futbol 11–style Mystery Player Spotlight Stage */}
      <div
        className={`card gp-spotlight ${finished ? (won ? 'won' : 'lost') : ''}`}
        style={
          finished
            ? {
                borderColor: `${targetColor}88`,
                background: `radial-gradient(circle at 50% 0%, ${targetColor}38, transparent 62%), var(--card)`,
              }
            : undefined
        }
      >
        <div className="gp-spot-wrap">
          <div className={`gp-photo gp-photo-lg ${finished ? 'revealed' : 'sil'}`}>
            {finished ? (
              target.headshot ? (
                <img src={target.headshot} alt={target.name} width={112} height={112} referrerPolicy="no-referrer" />
              ) : (
                <Avatar name={target.name} jersey={target.jersey} teamColor={targetColor} />
              )
            ) : showSilhouette && target.headshot ? (
              <>
                <img src={target.headshot} alt="Mystery player silhouette" width={112} height={112} referrerPolicy="no-referrer" />
                <span className="gp-sil-q" aria-hidden="true">?</span>
              </>
            ) : (
              <>
                <svg className="gpv-sil-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <defs>
                    <radialGradient id="gpSpotGlow" cx="50%" cy="38%" r="55%">
                      <stop offset="0%" stopColor="#f5c542" stopOpacity="0.45" />
                      <stop offset="65%" stopColor="#f5c542" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#0e1013" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="gpSpotBody" x1="32" y1="10" x2="32" y2="62" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#1e232c" />
                      <stop offset="100%" stopColor="#090b0f" />
                    </linearGradient>
                  </defs>
                  <circle cx="32" cy="32" r="31" fill="url(#gpSpotGlow)" />
                  <path
                    d="M32 10c-7.4 0-12.6 5.1-12.6 12.2 0 4.2 1.8 7.8 4.9 9.9l.5 2.4c-6.8 1.5-13.1 4.6-16.4 10.6L6 58h52l-2.4-12.9c-3.3-6-9.6-9.1-16.4-10.6l.5-2.4c3.1-2.1 4.9-5.7 4.9-9.9C44.6 15.1 39.4 10 32 10Z"
                    fill="url(#gpSpotBody)"
                    stroke="#f5c542"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22.5 22.8c2.6-1.4 6-2 9.5-2s6.9.6 9.5 2"
                    stroke="#f5c542"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="gp-sil-q" aria-hidden="true">?</span>
              </>
            )}
          </div>
          {finished && target.team?.logo && (
            <img src={target.team.logo} alt={target.team.abbr} width={30} height={30} className="gp-spot-logo" />
          )}
        </div>

        {finished ? (
          <div className="gp-spot-info">
            <span className={`gp-rev-eyebrow ${won ? '' : 'miss'}`}>
              {won ? `SOLVED IN ${guesses.length} ${guesses.length === 1 ? 'TRY' : 'TRIES'}!` : 'THE MYSTERY PLAYER WAS'}
            </span>
            <h3>
              <Link to={`/player/${target.id}`}>{target.name}</Link>
            </h3>
            <div className="gp-spot-meta">
              {[target.team?.name, target.position, target.jersey && `#${target.jersey}`, target.age && `Age ${target.age}`, target.college]
                .filter(Boolean)
                .map((item) => (
                  <span key={item}>{item}</span>
                ))}
            </div>
          </div>
        ) : (
          <div className="gp-spot-info">
            <span className="gp-rev-eyebrow">
              {showSilhouette ? 'REAL SILHOUETTE HINT ACTIVE' : isCfb ? 'WHO IS THIS CFB STAR?' : 'WHO IS THIS NFL STAR?'}
            </span>
            <div className="gp-tries-dots" aria-label={`${maxGuesses - guesses.length} guesses left`}>
              {Array.from({ length: maxGuesses }, (_, i) => (
                <span key={i} className={`gp-dot ${i < guesses.length ? 'used' : ''}`} />
              ))}
            </div>
            <small className="gp-spot-sub">
              {maxGuesses - guesses.length} {maxGuesses - guesses.length === 1 ? 'guess' : 'guesses'} remaining
              {showCollege && (isCfb ? target.born : target.college) ? (
                <> · {isCfb ? 'Hometown' : 'College'}: <b>{isCfb ? target.born : target.college}</b></>
              ) : null}
            </small>
          </div>
        )}

        {!finished && (
          <div className="gp-search-wrap">
            <input
              type="search"
              className="gp-search-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={submitting ? 'Checking player…' : `Type ${isCfb ? 'a CFB' : 'an NFL'} player name to guess…`}
              disabled={submitting}
            />
            {suggestions.length > 0 && (
              <div className="gp-dropdown">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="hit"
                    onClick={() => { void submitGuess(s.id) }}
                  >
                    {s.headshot ? (
                      <img src={s.headshot} alt="" width={28} height={28} className="hit-img cmp-hit-img" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="noimg" />
                    )}
                    <b>{s.name}</b>
                    <small>{[s.pos, s.teamAbbr].filter(Boolean).join(' · ')}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card gp-board">
        <div className="gp-row gp-head-row">
          <span>Player</span>
          <span>{isCfb ? 'School' : 'Team'}</span>
          <span>{isCfb ? 'Conf' : 'Division'}</span>
          <span>Pos</span>
          <span>{isCfb ? 'Class' : 'Age'}</span>
          <span>#</span>
        </div>

        {guesses.length === 0 ? (
          <p className="gp-empty">
            Guess any current {isCfb ? '2026 CFB' : 'NFL'} star above. 🟩 = exact match · 🟨 = close ({isCfb ? 'same conf, side of ball, ±1 class, ±5 jersey' : 'same conf, side of ball, ±2 age, ±5 jersey'}) · ↑/↓ = target is higher or lower.
          </p>
        ) : (
          guesses.map((g) => (
            <div className="gp-row" key={g.profile.id}>
              <div className="gp-who">
                <Avatar
                  name={g.profile.name}
                  jersey={g.profile.jersey}
                  headshot={g.profile.headshot}
                  teamColor={readableColor(g.profile.team?.color ?? '#555')}
                />
                <b>{g.profile.name}</b>
              </div>
              <div className={`gp-tile ${g.teamMatch}`}>
                {g.profile.team?.logo && <img src={g.profile.team.logo} alt="" width={20} height={20} />}
                <span>{g.profile.team?.abbr ?? 'FA'}</span>
              </div>
              <div className={`gp-tile ${g.divMatch}`}>
                <span>{g.divLabel}</span>
              </div>
              <div className={`gp-tile ${g.posMatch}`}>
                <span>{g.profile.position || '—'}</span>
              </div>
              <div className={`gp-tile ${g.ageMatch}`}>
                <span className="num">
                  {isCfb ? classRank(g.profile.experience).short : (g.profile.age ?? '—')} {g.ageArrow}
                </span>
              </div>
              <div className={`gp-tile ${g.numMatch}`}>
                <span className="num">{g.profile.jersey ? `#${g.profile.jersey}` : '—'} {g.numArrow}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
