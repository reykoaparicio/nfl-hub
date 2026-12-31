import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPlayer, fetchPlayerStats, searchPlayers, type Team } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague, type LeagueId } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { CFB_TRANSFER_LEGENDS } from './cfbData'
import { DIFFICULTY_LABEL, copyShareText, todayKey, useGamesStats, type Difficulty } from './gameData'
import DifficultySelector, { type DifficultyOption } from './DifficultySelector'
import { GRID_LEGENDS, buildTeamGrid, legendsForPair, type GridLegend } from './gridPlayers'
import { fetchLegendPhotos } from './legendPhotos'

const GRID_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Rookie Tier',
    headline: '10 Guesses',
    bullets: ['1 extra mulligan', 'Popular high-overlap franchises', 'Square hint button unlocked'],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'Pro Tier',
    headline: '9 Guesses',
    bullets: ['Classic 9-for-9 grid rules', 'All 32 NFL franchises', 'Active players & legends'],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Hall of Fame',
    headline: 'Sudden Death',
    bullets: ['1 wrong guess ends the grid', 'Tougher franchise pairings', 'Zero hints allowed'],
  },
]

const CFB_GRID_DIFF_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    label: 'Easy',
    sub: 'Freshman Tier',
    headline: '10 Guesses',
    bullets: ['1 extra mulligan', 'Top powerhouse portal hubs', 'Square hint button unlocked'],
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'All-Conf Tier',
    headline: '9 Guesses',
    bullets: ['Classic 9-for-9 grid rules', 'Major FBS transfer portal programs', 'Active players & college legends'],
  },
  {
    id: 'hard',
    label: 'Hard',
    sub: 'Heisman Tier',
    headline: 'Sudden Death',
    bullets: ['1 wrong guess ends the grid', 'Tougher school pairings', 'Zero hints allowed'],
  },
]

const guessesForDiff = (d: Difficulty) => (d === 'easy' ? 10 : 9)

interface GridAnswer {
  id: string
  name: string
  pos: string
  headshot?: string
  revealed?: boolean
}

interface SearchOption {
  id: string
  name: string
  pos: string
  sub: string
  headshot?: string
  legendTeams?: string[]
  espnId?: string
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return v
}

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function TeamPairPicker({
  league,
  legends,
  rowTeam,
  colTeam,
  usedNames,
  allowHint,
  onPick,
  onClose,
}: {
  league: LeagueId
  legends: readonly GridLegend[]
  rowTeam: Team
  colTeam: Team
  usedNames: Set<string>
  allowHint: boolean
  onPick: (res: { ok: true; answer: GridAnswer } | { ok: false; reason: string }) => void
  onClose: () => void
}) {
  const isCfb = league === 'cfb'
  const [q, setQ] = useState('')
  const [checking, setChecking] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [legendPhotos, setLegendPhotos] = useState<Record<string, string>>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const debounced = useDebounced(q.trim(), 200)

  const hintCandidate = useMemo(() => {
    const cands = legendsForPair(rowTeam.id, colTeam.id, legends)
    return cands.find((c) => !usedNames.has(normalizeName(c.name))) ?? cands[0]
  }, [rowTeam.id, colTeam.id, legends, usedNames])

  const searchQ = useQuery({
    queryKey: ['grid-team-search', league, debounced],
    queryFn: () => searchPlayers(debounced, league),
    enabled: debounced.length >= 2,
    staleTime: 60_000,
  })

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const options = useMemo<SearchOption[]>(() => {
    const term = q.trim().toLowerCase()
    if (term.length < 2) return []

    const out: SearchOption[] = []
    const byNorm = new Map<string, SearchOption>()

    // 1. Live ESPN active players first (they carry headshots + live ESPN IDs)
    for (const p of searchQ.data ?? []) {
      const norm = normalizeName(p.name)
      const legend = legends.find((l) => normalizeName(l.name) === norm)
      const opt: SearchOption = {
        id: p.id,
        name: p.name,
        pos: p.position || legend?.pos || (isCfb ? 'CFB' : 'NFL'),
        sub: [p.position, p.teamAbbr || 'Active'].filter(Boolean).join(' · '),
        headshot: p.headshot,
        legendTeams: legend?.teams,
        espnId: p.id,
      }
      byNorm.set(norm, opt)
      out.push(opt)
    }

    // 2. Curated all-time legends & multi-team players (covers retired legends too)
    for (const l of legends) {
      if (!l.name.toLowerCase().includes(term)) continue
      const norm = normalizeName(l.name)
      if (byNorm.has(norm)) continue
      const opt: SearchOption = {
        id: l.id,
        name: l.name,
        pos: l.pos,
        sub: `${l.pos} · ${isCfb ? 'CFB Transfer' : 'NFL Career'}`,
        legendTeams: l.teams,
      }
      byNorm.set(norm, opt)
      out.push(opt)
      if (out.length >= 10) break
    }

    return out.slice(0, 10)
  }, [q, searchQ.data, legends, isCfb])

  // Prefetch real portraits for retired legends & transfer players right in the search dropdown
  const missingLegendKey = useMemo(
    () =>
      debounced.length < 2
        ? ''
        : options
            .filter((o) => !o.headshot && !(o.name in legendPhotos))
            .map((o) => `${o.name}|${o.pos}`)
            .join(';;'),
    [debounced, options, legendPhotos],
  )

  useEffect(() => {
    if (!missingLegendKey) return
    let cancelled = false
    const targets = missingLegendKey.split(';;').map((pair) => {
      const [name, pos] = pair.split('|')
      return { name, pos }
    })
    void fetchLegendPhotos(targets).then((map) => {
      if (cancelled) return
      setLegendPhotos((cur) => {
        const next = { ...cur }
        for (const t of targets) next[t.name] = map.get(t.name) ?? ''
        return next
      })
    })
    return () => { cancelled = true }
  }, [missingLegendKey])

  const verify = async (opt: SearchOption) => {
    if (checking) return
    const norm = normalizeName(opt.name)
    if (usedNames.has(norm)) {
      setErr(`${opt.name} was already used in another square.`)
      return
    }

    // Fast path: curated career history already confirms both teams!
    if (opt.legendTeams && opt.legendTeams.includes(rowTeam.id) && opt.legendTeams.includes(colTeam.id)) {
      let headshot: string | undefined = opt.headshot || legendPhotos[opt.name] || undefined
      if (!headshot) {
        setChecking(true)
        try {
          const photos = await fetchLegendPhotos([{ name: opt.name, pos: opt.pos }])
          headshot = photos.get(opt.name)
        } finally {
          setChecking(false)
        }
      }
      onPick({
        ok: true,
        answer: { id: opt.id, name: opt.name, pos: opt.pos, headshot },
      })
      return
    }

    // Live ESPN career check for any active player (catches recent signings/trades & depth players)
    if (opt.espnId) {
      setChecking(true)
      try {
        const [profile, stats] = await Promise.all([
          fetchPlayer(opt.espnId, league).catch(() => null),
          fetchPlayerStats(opt.espnId, league).catch(() => []),
        ])
        const teamIds = new Set<string>(opt.legendTeams ?? [])
        if (profile?.team?.id) teamIds.add(String(profile.team.id))
        for (const cat of stats) {
          for (const s of cat.seasons) {
            if (s.teamId) teamIds.add(String(s.teamId))
          }
        }
        const playedRow = teamIds.has(rowTeam.id)
        const playedCol = teamIds.has(colTeam.id)
        if (playedRow && playedCol) {
          onPick({
            ok: true,
            answer: {
              id: opt.id,
              name: profile?.name ?? opt.name,
              pos: profile?.position || opt.pos,
              headshot: profile?.headshot ?? opt.headshot,
            },
          })
          return
        }
        const missing = !playedRow && !playedCol
          ? `either ${rowTeam.abbr} or ${colTeam.abbr}`
          : !playedRow
            ? rowTeam.name
            : colTeam.name
        onPick({ ok: false, reason: `${opt.name} has no recorded ${isCfb ? 'CFB' : 'NFL'} games with ${missing}.` })
        return
      } finally {
        setChecking(false)
      }
    }

    onPick({
      ok: false,
      reason: `${opt.name} did not play for both ${rowTeam.abbr} and ${colTeam.abbr}.`,
    })
  }

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div
        className="palette g-picker"
        role="dialog"
        aria-modal="true"
        aria-label={`Pick a player for ${rowTeam.name} and ${colTeam.name}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="gp-head">
          <div className="gp-pair-logos">
            <img src={rowTeam.logo} alt={rowTeam.abbr} width={30} height={30} />
            <span>×</span>
            <img src={colTeam.logo} alt={colTeam.abbr} width={30} height={30} />
          </div>
          <div>
            <b>{rowTeam.abbr} × {colTeam.abbr}</b>
            <small>Played for both {rowTeam.name} &amp; {colTeam.name}</small>
          </div>
          {allowHint && hintCandidate && (
            <button
              type="button"
              className="prof-outline-btn gp-hint-btn"
              disabled={showHint}
              onClick={() => setShowHint(true)}
            >
              {showHint ? 'Hint shown' : 'Hint'}
            </button>
          )}
          <button type="button" className="auth-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        {showHint && hintCandidate && (
          <div className="gp-hint-bar">
            Hint: Position <b>{hintCandidate.pos}</b> · Initials{' '}
            <b>{hintCandidate.name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('. ')}.</b>
          </div>
        )}

        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setErr(null) }}
          placeholder={checking ? `Checking ${isCfb ? 'CFB' : 'NFL'} career history…` : `Search any active ${isCfb ? 'CFB' : 'NFL'} player or legend…`}
          disabled={checking}
        />

        {err && <div className="gp-err">{err}</div>}

        <div className="palette-results">
          {debounced.length < 2 && (
            <p className="hint">Name any current player or legend who suited up for both {rowTeam.abbr} and {colTeam.abbr}.</p>
          )}
          {searchQ.isFetching && options.length === 0 && <p className="hint">Searching {isCfb ? 'CFB' : 'NFL'} players…</p>}
          {!searchQ.isFetching && debounced.length >= 2 && options.length === 0 && (
            <p className="hint">No matching players found.</p>
          )}
          {options.map((opt) => {
            const img = opt.headshot ?? legendPhotos[opt.name]
            return (
              <button
                key={opt.id}
                type="button"
                className="hit"
                disabled={checking}
                onClick={() => { void verify(opt) }}
              >
                {img ? (
                  <img src={img} alt="" width={28} height={28} className="hit-img cmp-hit-img" referrerPolicy="no-referrer" />
                ) : (
                  <span className="hit-badge">{opt.pos}</span>
                )}
                <b>{opt.name}</b>
                <small>{opt.sub}</small>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function NflGridGame() {
  const { league, isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()
  const legends = isCfb ? CFB_TRANSFER_LEGENDS : GRID_LEGENDS
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [mode, setMode] = useState<'daily' | 'endless'>('daily')
  const [seedNonce, setSeedNonce] = useState(0)
  const [cells, setCells] = useState<Record<string, GridAnswer>>({})
  const [guessesLeft, setGuessesLeft] = useState(9)
  const [missedOnce, setMissedOnce] = useState(false)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [gaveUp, setGaveUp] = useState(false)
  const [copied, setCopied] = useState(false)

  const today = todayKey()
  const allTeams = useMemo(
    () => [...dir.values()].map((x) => x.team).sort((a, b) => a.id.localeCompare(b.id)),
    [dir],
  )

  const activeDiff: Difficulty = difficulty ?? 'medium'
  const seed = mode === 'daily' ? `${league}grid-teams-${today}-${activeDiff}` : `${league}grid-teams-free-${activeDiff}-${seedNonce}`
  const grid = useMemo(() => buildTeamGrid(allTeams, seed, activeDiff, legends), [allTeams, seed, activeDiff, legends])

  const solvedCount = Object.values(cells).filter((c) => !c.revealed).length
  const suddenDeathOut = activeDiff === 'hard' && missedOnce
  const finished = solvedCount === 9 || guessesLeft <= 0 || suddenDeathOut || gaveUp
  const usedNames = useMemo(
    () => new Set(Object.values(cells).map((c) => normalizeName(c.name))),
    [cells],
  )

  const startWithDifficulty = (nextDiff: Difficulty) => {
    setDifficulty(nextDiff)
    setCells({})
    setGuessesLeft(guessesForDiff(nextDiff))
    setMissedOnce(false)
    setActiveKey(null)
    setFeedback(null)
    setGaveUp(false)
    setCopied(false)
  }

  const reset = (nextMode: 'daily' | 'endless', bump = false) => {
    setMode(nextMode)
    if (bump) setSeedNonce((n) => n + 1)
    setCells({})
    setGuessesLeft(guessesForDiff(activeDiff))
    setMissedOnce(false)
    setActiveKey(null)
    setFeedback(null)
    setGaveUp(false)
    setCopied(false)
  }

  const revealMissed = (curCells: Record<string, GridAnswer>) => {
    if (!grid) return
    const taken = new Set(Object.values(curCells).map((c) => normalizeName(c.name)))
    const next: Record<string, GridAnswer> = { ...curCells }
    const revealedList: { key: string; name: string; pos: string }[] = []
    grid.rows.forEach((rt, r) => {
      grid.cols.forEach((ct, c) => {
        const key = `${r}-${c}`
        if (next[key]) return
        const candidates = legendsForPair(rt.id, ct.id, legends)
        const pick = candidates.find((p) => !taken.has(normalizeName(p.name))) ?? candidates[0]
        if (pick) {
          taken.add(normalizeName(pick.name))
          next[key] = { id: pick.id, name: pick.name, pos: pick.pos, revealed: true }
          revealedList.push({ key, name: pick.name, pos: pick.pos })
        }
      })
    })
    setCells(next)

    if (revealedList.length > 0) {
      void fetchLegendPhotos(revealedList).then((photos) => {
        if (photos.size === 0) return
        setCells((cur) => {
          const updated = { ...cur }
          for (const item of revealedList) {
            const url = photos.get(item.name)
            if (url && updated[item.key] && !updated[item.key].headshot) {
              updated[item.key] = { ...updated[item.key], headshot: url }
            }
          }
          return updated
        })
      })
    }
  }

  const handlePick = (key: string, res: { ok: true; answer: GridAnswer } | { ok: false; reason: string }) => {
    const nextLeft = guessesLeft - 1
    setGuessesLeft(nextLeft)
    setActiveKey(null)
    if (res.ok) {
      const nextCells: Record<string, GridAnswer> = { ...cells, [key]: res.answer }
      setCells(nextCells)
      const nextScore = Object.values(nextCells).filter((c) => !c.revealed).length
      setFeedback({ tone: 'ok', text: `Correct! ${res.answer.name} (${nextScore}/9)` })
      if (nextScore > stats.gridBest) updateStats({ gridBest: nextScore })
      if (nextScore === 9) {
        unlockAchievement(user?.uid, 'grid_solve')
        if (nextLeft === guessesForDiff(activeDiff) - 9) unlockAchievement(user?.uid, 'grid_flawless')
        if (activeDiff === 'hard') unlockAchievement(user?.uid, 'grid_hard')
      }
      if (nextScore === 9 && mode === 'daily') {
        updateStats({ gridDailyDone: today, gridBest: 9 })
      } else if (nextLeft <= 0) {
        revealMissed(nextCells)
      }
    } else {
      if (activeDiff === 'hard') {
        setMissedOnce(true)
        setFeedback({ tone: 'err', text: `${res.reason} Sudden Death — game over!` })
        revealMissed(cells)
      } else {
        setFeedback({ tone: 'err', text: `${res.reason} (${nextLeft} ${nextLeft === 1 ? 'guess' : 'guesses'} left)` })
        if (nextLeft <= 0) revealMissed(cells)
      }
    }
  }

  const handleGiveUp = () => {
    setGaveUp(true)
    setActiveKey(null)
    revealMissed(cells)
  }

  const handleShare = async () => {
    const lines = [0, 1, 2].map((r) =>
      [0, 1, 2]
        .map((c) => {
          const cell = cells[`${r}-${c}`]
          return cell && !cell.revealed ? '🟩' : '⬜'
        })
        .join(''),
    )
    const header = mode === 'daily'
      ? `${isCfb ? 'CFB Transfer Grid 3×3' : 'NFL Team Grid 3×3'} (${DIFFICULTY_LABEL[activeDiff]}) · ${today}`
      : `${isCfb ? 'CFB Transfer Grid 3×3' : 'NFL Team Grid 3×3'} (${DIFFICULTY_LABEL[activeDiff]})`
    const ok = await copyShareText(`${header}\nScore: ${solvedCount}/9\n${lines.join('\n')}`)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!difficulty) {
    return (
      <DifficultySelector
        title={isCfb ? 'CFB Transfer Grid 3×3' : 'NFL Grid 3×3'}
        subtitle={
          isCfb
            ? 'Name a transfer portal star or college legend who played for both the row and column schools.'
            : 'Name an active NFL player or legend who played for both the row and column teams.'
        }
        options={isCfb ? CFB_GRID_DIFF_OPTIONS : GRID_DIFF_OPTIONS}
        onSelect={startWithDifficulty}
      />
    )
  }

  if (!grid) return <p className="msg">Loading {isCfb ? 'CFB schools' : 'NFL teams'}…</p>

  const activeCoords = activeKey ? activeKey.split('-').map(Number) : null
  const activeRowTeam = activeCoords ? grid.rows[activeCoords[0]] : null
  const activeColTeam = activeCoords ? grid.cols[activeCoords[1]] : null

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
          <span className="g-pill">Score: <b className="num">{solvedCount}/9</b></span>
          <span className="g-pill">
            {activeDiff === 'hard' ? 'Sudden Death' : <>Guesses left: <b className="num">{guessesLeft}</b></>}
          </span>
          {!finished ? (
            <button type="button" className="prof-outline-btn g-danger-btn" onClick={handleGiveUp}>Give up</button>
          ) : (
            <>
              <button type="button" className="prof-outline-btn" onClick={handleShare}>
                {copied ? '✓ Copied!' : 'Share grid'}
              </button>
              <button type="button" className="signin-btn" onClick={() => reset('endless', true)}>
                New grid
              </button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div className={`g-banner ${feedback.tone}`} role="status">{feedback.text}</div>
      )}

      <div className="card grid3-wrap">
        <div className="grid3">
          <div className="grid3-corner">
            <span>{isCfb ? 'CFB' : 'NFL'}</span>
            <b>GRID</b>
          </div>

          {grid.cols.map((team) => {
            const color = readableColor(team.color)
            return (
              <div
                className="grid3-col-h grid3-team-col"
                key={team.id}
                style={{ borderTopColor: color }}
                title={team.name}
              >
                <img src={team.logo} alt={team.name} width={36} height={36} />
                <b>{team.abbr}</b>
              </div>
            )
          })}

          {grid.rows.map((rowTeam, r) => {
            const color = readableColor(rowTeam.color)
            return (
              <div className="grid3-row" key={rowTeam.id}>
                <div className="grid3-row-h" style={{ borderLeftColor: color }} title={rowTeam.name}>
                  <img src={rowTeam.logo} alt={rowTeam.name} width={36} height={36} />
                  <b>{rowTeam.abbr}</b>
                </div>

                {grid.cols.map((colTeam, c) => {
                  const key = `${r}-${c}`
                  const cell = cells[key]
                  const solved = Boolean(cell && !cell.revealed)
                  const missed = Boolean(cell?.revealed)
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`grid3-cell ${solved ? 'solved' : ''} ${missed ? 'missed' : ''}`}
                      disabled={finished || Boolean(cell)}
                      onClick={() => setActiveKey(key)}
                      aria-label={`Played for ${rowTeam.name} and ${colTeam.name}`}
                    >
                      {cell ? (
                        <>
                          <Avatar
                            name={cell.name}
                            jersey=""
                            headshot={cell.headshot}
                            teamColor={missed ? '#ff6b6d' : color}
                          />
                          <span className="g3-pname">{cell.name}</span>
                          <small>{cell.pos}</small>
                        </>
                      ) : (
                        <span className="g3-plus">+</span>
                      )}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {activeKey && activeRowTeam && activeColTeam && !finished && (
        <TeamPairPicker
          league={league}
          legends={legends}
          rowTeam={activeRowTeam}
          colTeam={activeColTeam}
          usedNames={usedNames}
          allowHint={activeDiff === 'easy'}
          onPick={(res) => handlePick(activeKey, res)}
          onClose={() => setActiveKey(null)}
        />
      )}
    </div>
  )
}
