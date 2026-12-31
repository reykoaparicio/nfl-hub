import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchPlayers } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { unlockAchievement } from '../../lib/achievements'
import { readableColor } from '../../lib/color'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { CFB_ACTIVE_TRANSFER_NAMES, CFB_HISTORIC_PLAYERS, CFB_TRANSFER_LEGENDS } from './cfbData'
import DifficultySelector, { type DifficultyOption } from './DifficultySelector'
import {
  copyShareText,
  createRng,
  DIFFICULTY_LABEL,
  todayKey,
  useGamesStats,
  type Difficulty,
} from './gameData'
import { GRID_LEGENDS, type GridLegend } from './gridPlayers'
import { HISTORIC_PLAYERS } from './historicPlayers'
import { fetchLegendPhotos } from './legendPhotos'

const maxTriesFor = (d: Difficulty, stops: number) =>
  d === 'easy' ? Math.max(5, stops + 2) : d === 'hard' ? Math.max(4, stops) : Math.max(5, stops + 1)

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function useDebounced(value: string, ms: number): string {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return v
}

interface GuessOption {
  id: string
  norm: string
  name: string
  pos: string
  teams: string[]
  headshot?: string
  sub: string
}

const ICONIC_NAMES = new Set([
  'Tom Brady', 'Peyton Manning', 'Brett Favre', 'Drew Brees', 'Joe Montana', 'Kurt Warner',
  'Aaron Rodgers', 'Russell Wilson', 'Matthew Stafford', 'Jared Goff', 'Kirk Cousins',
  'Baker Mayfield', 'Randy Moss', 'Jerry Rice', 'Terrell Owens', 'Davante Adams',
  'Stefon Diggs', 'Tyreek Hill', 'DeAndre Hopkins', 'Amari Cooper', 'A.J. Brown',
  'Odell Beckham Jr.', 'Julio Jones', 'Cooper Kupp', 'DK Metcalf', 'Deebo Samuel',
  'Saquon Barkley', 'Derrick Henry', 'Christian McCaffrey', 'Marshawn Lynch', 'Adrian Peterson',
  'Frank Gore', 'Rob Gronkowski', 'Tony Gonzalez', 'J.J. Watt', 'Khalil Mack', 'Von Miller',
  'Deion Sanders', 'Charles Woodson', 'Darrelle Revis', 'Richard Sherman', 'Jalen Ramsey',
  'Reggie White', 'Stephon Gilmore', 'Tyrann Mathieu', 'Micah Parsons',
])

const CAREER_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Rookie Tier',
    headline: 'Stops + 2',
    bullets: [
      'Iconic NFL legends & superstars',
      'Starts with Team #1 — misses reveal next',
      'Position visible · Extra cushion tries',
    ],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'Pro Tier',
    headline: 'Stops + 1',
    bullets: [
      'Multi-team starters (3+ franchises)',
      'Starts with Team #1 — misses reveal next',
      'Position unlocks after 1st miss',
    ],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Hall of Fame',
    headline: '1 Per Stop',
    bullets: [
      'Classic NFL journeymen (4+ franchises)',
      'Starts with Team #1 — misses reveal next',
      'Position hidden until 2nd miss',
    ],
  },
]

const ICONIC_CFB_NAMES = new Set([
  // Current 2026 college football transfer stars (heavily prioritized!)
  ...CFB_ACTIVE_TRANSFER_NAMES,
  // Plus a small handful of all-time iconic Heisman transfers
  'Joe Burrow', 'Cam Newton', 'Jayden Daniels', 'Caleb Williams', 'Jalen Hurts', 'Baker Mayfield',
])

const CFB_CAREER_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Freshman Tier',
    headline: 'Stops + 2',
    bullets: [
      '2026 active college portal stars (+ Heisman greats)',
      'Starts with School #1 — misses reveal next',
      'Position visible · Extra cushion tries',
    ],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'All-Conf Tier',
    headline: 'Stops + 1',
    bullets: [
      'Current 2026 Power-4 transfer portal stars',
      'Starts with School #1 — misses reveal next',
      'Position unlocks after 1st miss',
    ],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Heisman Tier',
    headline: '1 Per Stop',
    bullets: [
      '3-school portal journeymen & deep CFB transfers',
      'Starts with School #1 — misses reveal next',
      'Position hidden until 2nd miss',
    ],
  },
]

function poolForDifficulty(diff: Difficulty, isCfb: boolean): GridLegend[] {
  const source = isCfb ? CFB_TRANSFER_LEGENDS : GRID_LEGENDS
  const iconic = isCfb ? ICONIC_CFB_NAMES : ICONIC_NAMES
  const valid = source.filter((p) => p.teams.length >= 2)
  if (isCfb) {
    const activeNow = valid.filter((p) => CFB_ACTIVE_TRANSFER_NAMES.has(p.name))
    if (diff === 'easy') {
      // Mostly current 2026 CFB headliners + 6 iconic Heisman transfers
      const hits = valid.filter((p) => iconic.has(p.name))
      return hits.length >= 8 ? hits : activeNow
    }
    if (diff === 'medium') {
      // Current 2026 active CFB transfers only!
      return activeNow.length >= 12 ? activeNow : valid
    }
    // Hard CFB: 3-school active CFB portal journeymen first + 3-school CFB transfers
    const activeDeep = activeNow.filter((p) => p.teams.length >= 3)
    const allDeep = valid.filter((p) => p.teams.length >= 3)
    return activeDeep.length >= 6 ? [...activeDeep, ...activeNow.filter((p) => p.teams.length === 2).slice(0, 10)] : allDeep
  }
  if (diff === 'easy') {
    const hits = valid.filter((p) => iconic.has(p.name))
    return hits.length >= 8 ? hits : valid
  }
  if (diff === 'hard') {
    const hits = valid.filter((p) => p.teams.length >= 4 && !iconic.has(p.name))
    return hits.length >= 8 ? hits : valid.filter((p) => p.teams.length >= 4)
  }
  const hits = valid.filter((p) => p.teams.length >= 3)
  return hits.length >= 12 ? hits : valid
}

function initialsHint(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => (w ? `${w[0].toUpperCase()}${'•'.repeat(Math.max(1, Math.min(4, w.length - 1)))}` : ''))
    .join(' ')
}

export default function CareerPathGame() {
  const { league, isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()

  const legendsPool = isCfb ? CFB_TRANSFER_LEGENDS : GRID_LEGENDS
  const historicPool = isCfb ? CFB_HISTORIC_PLAYERS : HISTORIC_PLAYERS

  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [mode, setMode] = useState<'daily' | 'endless'>('daily')
  const [nonce, setNonce] = useState(0)
  const [q, setQ] = useState('')
  const [guesses, setGuesses] = useState<GuessOption[]>([])
  const [gaveUp, setGaveUp] = useState(false)
  const [copied, setCopied] = useState(false)
  const [photos, setPhotos] = useState<Record<string, string>>({})

  const today = todayKey()
  const activeDiff: Difficulty = difficulty ?? 'easy'
  const debouncedQ = useDebounced(q.trim(), 180)

  const target = useMemo<GridLegend | null>(() => {
    const pool = poolForDifficulty(activeDiff, isCfb)
    if (pool.length === 0) return null
    const seed = mode === 'daily' ? `career:${league}:${today}:${activeDiff}` : `career:${league}:endless:${activeDiff}:${nonce}`
    const rng = createRng(seed)
    return pool[Math.floor(rng() * pool.length)]
  }, [activeDiff, isCfb, league, mode, today, nonce])

  const maxTries = maxTriesFor(activeDiff, target?.teams.length ?? 4)
  const targetNorm = target ? normalizeName(target.name) : ''
  const won = Boolean(target && guesses.some((g) => g.norm === targetNorm))
  const lost = !won && (guesses.length >= maxTries || gaveUp)
  const finished = won || lost

  // Live ESPN search merged with all multi-team legends & historic stars so every player appears
  const searchQ = useQuery({
    queryKey: ['career-path-search', league, debouncedQ],
    queryFn: () => searchPlayers(debouncedQ, league),
    enabled: Boolean(difficulty && !finished && debouncedQ.length >= 2),
    staleTime: 60_000,
  })

  // Prefetch real portrait for target via unified ESPN (NFL + CFB) -> Wikipedia -> TheSportsDB resolver
  useEffect(() => {
    if (!difficulty || !target) return
    const key = target.name
    if (photos[key]) return
    let cancelled = false

    const resolveTargetPhoto = async () => {
      const map = await fetchLegendPhotos([{ name: target.name, pos: target.pos }])
      const url = map.get(target.name)
      if (!cancelled && url) {
        setPhotos((cur) => ({ ...cur, [key]: url }))
      }
    }

    void resolveTargetPhoto()
    return () => { cancelled = true }
  }, [difficulty, target, photos])

  const guessedNorms = useMemo(() => new Set(guesses.map((g) => g.norm)), [guesses])

  const legendByNorm = useMemo(() => {
    const m = new Map<string, GridLegend>()
    for (const l of legendsPool) m.set(normalizeName(l.name), l)
    return m
  }, [legendsPool])

  const suggestions = useMemo<GuessOption[]>(() => {
    const raw = q.trim().toLowerCase()
    const normTerm = normalizeName(raw)
    if (normTerm.length < 2) return []

    const out: GuessOption[] = []
    const seen = new Set<string>()

    // 1. Live ESPN active players (with official headshots)
    for (const p of searchQ.data ?? []) {
      const norm = normalizeName(p.name)
      if (seen.has(norm) || guessedNorms.has(norm)) continue
      seen.add(norm)
      const legend = legendByNorm.get(norm)
      out.push({
        id: p.id,
        norm,
        name: p.name,
        pos: p.position || legend?.pos || (isCfb ? 'CFB' : 'NFL'),
        teams: legend?.teams ?? [],
        headshot: p.headshot,
        sub: [p.position || legend?.pos, p.teamAbbr || (legend ? `${legend.teams.length} ${isCfb ? 'schools' : 'teams'}` : 'Active')].filter(Boolean).join(' · '),
      })
    }

    // 2. Curated multi-team legends & active stars (punctuation-insensitive match so "aj brown" matches "A.J. Brown")
    for (const l of legendsPool) {
      const norm = normalizeName(l.name)
      if (seen.has(norm) || guessedNorms.has(norm)) continue
      if (!norm.includes(normTerm) && !l.name.toLowerCase().includes(raw)) continue
      seen.add(norm)
      out.push({
        id: l.id,
        norm,
        name: l.name,
        pos: l.pos,
        teams: l.teams,
        headshot: photos[l.name],
        sub: `${l.pos} · ${l.teams.length} ${isCfb ? 'CFB schools' : 'NFL teams'}`,
      })
      if (out.length >= 10) break
    }

    // 3. Additional Legends from HISTORIC_PLAYERS / CFB_HISTORIC_PLAYERS
    if (out.length < 10) {
      for (const h of historicPool) {
        const norm = normalizeName(h.name)
        if (seen.has(norm) || guessedNorms.has(norm)) continue
        if (!norm.includes(normTerm) && !h.name.toLowerCase().includes(raw)) continue
        seen.add(norm)
        out.push({
          id: h.id,
          norm,
          name: h.name,
          pos: h.pos,
          teams: h.teams,
          headshot: photos[h.name],
          sub: `${h.pos} · ${h.era}`,
        })
        if (out.length >= 10) break
      }
    }

    // Sort exact/prefix matches first
    return out
      .sort((a, b) => {
        const aStarts = a.norm.startsWith(normTerm) ? 0 : 1
        const bStarts = b.norm.startsWith(normTerm) ? 0 : 1
        return aStarts - bStarts
      })
      .slice(0, 8)
  }, [q, searchQ.data, guessedNorms, legendByNorm, legendsPool, historicPool, isCfb, photos])

  const missingSuggestionKey = useMemo(
    () =>
      debouncedQ.length < 2
        ? ''
        : suggestions
            .filter((s) => !s.headshot && !(s.name in photos))
            .map((s) => `${s.name}|${s.pos}`)
            .join(';;'),
    [debouncedQ, suggestions, photos],
  )

  useEffect(() => {
    if (!missingSuggestionKey) return
    let cancelled = false
    const targets = missingSuggestionKey.split(';;').map((pair) => {
      const [name, pos] = pair.split('|')
      return { name, pos }
    })
    void fetchLegendPhotos(targets).then((map) => {
      if (cancelled) return
      setPhotos((cur) => {
        const next = { ...cur }
        for (const t of targets) next[t.name] = map.get(t.name) ?? ''
        return next
      })
    })
    return () => { cancelled = true }
  }, [missingSuggestionKey])

  const reset = (nextMode: 'daily' | 'endless', bump = false) => {
    setMode(nextMode)
    if (bump) setNonce((n) => n + 1)
    setQ('')
    setGuesses([])
    setGaveUp(false)
    setCopied(false)
  }

  const startDifficulty = (d: Difficulty) => {
    setDifficulty(d)
    setQ('')
    setGuesses([])
    setGaveUp(false)
    setCopied(false)
  }

  const submitGuess = (pick: GuessOption) => {
    if (!target || finished || guessedNorms.has(pick.norm)) return
    const next = [pick, ...guesses]
    setGuesses(next)
    setQ('')

    if (pick.headshot) {
      setPhotos((cur) => (cur[pick.name] ? cur : { ...cur, [pick.name]: pick.headshot! }))
    }

    if (pick.norm === targetNorm) {
      unlockAchievement(user?.uid, 'career_win')
      if (next.length === 1) unlockAchievement(user?.uid, 'career_first', `Nailed ${target.name} on Guess #1!`)
      if (mode === 'daily' && stats.careerDailyDone !== today) {
        updateStats({ careerDailyDone: today, careerStreak: stats.careerStreak + 1 })
      } else if (stats.careerDailyDone !== today) {
        updateStats({ careerDailyDone: today })
      }
    }
  }

  const handleShare = async () => {
    if (!target) return
    const stops = target.teams.map((id) => dir.get(id)?.team.abbr ?? '?').join(' → ')
    const boxes = guesses.slice().reverse().map((g) => (g.norm === targetNorm ? '🟩' : '🟥')).join('')
    const header = mode === 'daily'
      ? `${isCfb ? 'CFB Transfer Path' : 'NFL Career Path'} (${DIFFICULTY_LABEL[activeDiff]}) · ${today}`
      : `${isCfb ? 'CFB Transfer Path' : 'NFL Career Path'} (${DIFFICULTY_LABEL[activeDiff]})`
    const ok = await copyShareText(
      `${header}\n${won ? `Solved in ${guesses.length}/${maxTries}` : `X/${maxTries}`}\n${boxes}\nPath: ${stops}`,
    )
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  // Step 0: Difficulty Selector Gate (matches Guess the Player & Grid)
  if (!difficulty) {
    return (
      <DifficultySelector
        title={isCfb ? 'CFB Transfer Path' : 'NFL Career Path'}
        subtitle={
          isCfb
            ? 'Trace a player’s chronological college transfer portal timeline and name the star before running out of tries.'
            : 'Trace a player’s chronological NFL franchise timeline and name the star before running out of tries.'
        }
        options={isCfb ? CFB_CAREER_DIFF_OPTIONS : CAREER_DIFF_OPTIONS}
        onSelect={startDifficulty}
      />
    )
  }

  if (!target) return <p className="msg">Loading {isCfb ? 'CFB transfer' : 'NFL career'} paths…</p>

  const wrongCount = guesses.filter((g) => g.norm !== targetNorm).length
  // Start with ONLY Team #1 revealed; each wrong guess reveals the next stop; win/finish reveals everything!
  const revealedStops = finished
    ? target.teams.length
    : Math.min(target.teams.length, 1 + wrongCount)
  const showPosHint = finished || activeDiff === 'easy' || (activeDiff === 'medium' && wrongCount >= 1) || (activeDiff === 'hard' && wrongCount >= 2)
  const showInitialsHint = finished || wrongCount >= 3
  const lastTeamId = target.teams[target.teams.length - 1]
  const accent = readableColor(dir.get(lastTeamId)?.team.color ?? '#2ee59d')
  const targetPhoto = photos[target.name]

  return (
    <div className="g-shell">
      <div className="g-toolbar">
        <div className="seg" role="group" aria-label="Puzzle mode">
          <button type="button" className={mode === 'daily' ? 'on' : ''} onClick={() => reset('daily')}>Daily</button>
          <button type="button" className={mode === 'endless' ? 'on' : ''} onClick={() => reset('endless', true)}>Unlimited</button>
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
          <span className="g-pill">Tries: <b className="num">{guesses.length}/{maxTries}</b></span>
          <span className="g-pill">Streak: <b className="num pk-w">{stats.careerStreak}</b></span>
          {!finished && (
            <button type="button" className="prof-outline-btn g-danger-btn" onClick={() => setGaveUp(true)}>
              Give up
            </button>
          )}
          {finished && (
            <>
              <button type="button" className="prof-outline-btn" onClick={handleShare}>
                {copied ? '✓ Copied!' : 'Share'}
              </button>
              <button type="button" className="signin-btn" onClick={() => reset('endless', true)}>
                Next player →
              </button>
            </>
          )}
        </div>
      </div>

      {/* Career Path Stage */}
      <div className={`card cp-stage ${won ? 'won' : lost ? 'lost' : ''}`} style={{ borderColor: finished ? `${accent}88` : undefined }}>
        <div className="cp-top">
          <span className="games-eyebrow">
            {won
              ? `✓ SOLVED IN ${guesses.length} ${guesses.length === 1 ? 'GUESS' : 'GUESSES'}`
              : lost
                ? 'CAREER PATH REVEALED'
                : `WHO PLAYED FOR THESE ${target.teams.length} ${isCfb ? 'SCHOOLS' : 'FRANCHISES'}?`}
          </span>
          <div className="cp-clues-row">
            <span className={`cp-clue-chip ${showPosHint ? 'on' : ''}`}>
              Pos: <b>{showPosHint ? target.pos : activeDiff === 'hard' ? 'Locked (2 misses)' : 'Locked (1 miss)'}</b>
            </span>
            <span className="cp-clue-chip on">
              Revealed: <b className="num">{revealedStops}/{target.teams.length} {isCfb ? 'schools' : 'teams'}</b>
            </span>
            <span className={`cp-clue-chip ${showInitialsHint ? 'on' : ''}`}>
              Initials: <b>{showInitialsHint ? initialsHint(target.name) : 'Locked (3 misses)'}</b>
            </span>
          </div>
        </div>

        {/* Chronological Franchise Logo Timeline */}
        <div className="cp-timeline" role="list" aria-label="Player career stops in order">
          {target.teams.map((tid, idx) => {
            const t = dir.get(tid)?.team
            const visible = idx < revealedStops
            const col = t ? readableColor(t.color) : '#555'
            return (
              <div key={`${tid}-${idx}`} className="cp-step-wrap" role="listitem">
                <div
                  className={`cp-stop ${visible ? 'open' : 'hidden'}`}
                  style={visible ? { borderColor: `${col}77`, background: `linear-gradient(155deg, ${col}24, var(--bg) 72%)` } : undefined}
                >
                  <span className="cp-stop-idx num">#{idx + 1}</span>
                  {visible && t ? (
                    <>
                      <img src={t.logo} alt={t.name} width={44} height={44} />
                      <b>{t.abbr}</b>
                      <small>{t.name.split(' ').slice(-1)[0]}</small>
                    </>
                  ) : (
                    <>
                      <span className="cp-stop-q">?</span>
                      <b>Hidden</b>
                      <small>Miss reveals</small>
                    </>
                  )}
                </div>
                {idx < target.teams.length - 1 && (
                  <span className="cp-arrow" aria-hidden="true">→</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Revealed Answer Card when finished */}
        {finished && (
          <div className="cp-reveal-bar">
            <Avatar name={target.name} jersey="" headshot={targetPhoto} teamColor={accent} />
            <div>
              <span className="cp-rev-lbl">{won ? 'CORRECT ANSWER' : 'THE MYSTERY PLAYER WAS'}</span>
              <h3>{target.name}</h3>
              <small>
                {target.pos} · {target.teams.map((id) => dir.get(id)?.team.abbr ?? id).join(' → ')}
              </small>
            </div>
          </div>
        )}

        {/* Search Input */}
        {!finished && (
          <div className="cp-search-box">
            <input
              type="search"
              className="prof-search cp-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                isCfb
                  ? 'Type any CFB player name (e.g. Darian Mensah, Sam Leavitt, Dante Moore, Cam Coleman)…'
                  : 'Type any NFL player name (e.g. Randy Moss, AJ Brown, Baker Mayfield)…'
              }
              aria-label={`Guess the ${isCfb ? 'CFB' : 'NFL'} player`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && suggestions[0]) {
                  e.preventDefault()
                  submitGuess(suggestions[0])
                }
              }}
            />
            {normalizeName(q).length >= 2 && (
              <div className="cp-dropdown">
                {suggestions.map((p) => (
                  <button key={p.norm} type="button" className="hit" onClick={() => submitGuess(p)}>
                    {p.headshot ? (
                      <img src={p.headshot} alt="" width={28} height={28} className="cmp-hit-img" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="hit-badge">{p.pos}</span>
                    )}
                    <b>{p.name}</b>
                    <small>{p.sub}</small>
                  </button>
                ))}
                {searchQ.isFetching && <p className="hint">Searching {isCfb ? 'CFB' : 'NFL'} players…</p>}
                {!searchQ.isFetching && suggestions.length === 0 && (
                  <p className="hint">No players found matching “{q.trim()}”.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Previous Guesses */}
        {guesses.length > 0 && (
          <div className="cp-guesses">
            {guesses.map((g, idx) => {
              const isHit = g.norm === targetNorm
              const samePos = g.pos.toUpperCase() === target.pos.toUpperCase()
              const sharedTeams = g.teams.filter((tid) => target.teams.includes(tid)).length
              return (
                <div key={g.norm} className={`cp-guess-row ${isHit ? 'hit' : 'miss'}`}>
                  <span className="cp-g-num num">#{guesses.length - idx}</span>
                  <Avatar name={g.name} jersey="" headshot={g.headshot ?? photos[g.name]} teamColor={isHit ? '#2ee59d' : '#555'} />
                  <b>{g.name}</b>
                  <span className={`cp-g-tag ${samePos ? 'ok' : ''}`}>{g.pos}</span>
                  <span className={`cp-g-tag ${sharedTeams > 0 || isHit ? 'ok' : ''}`}>
                    {isHit ? '✓ Exact Match!' : `${sharedTeams} shared ${isCfb ? 'school' : 'team'}${sharedTeams === 1 ? '' : 's'}`}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
