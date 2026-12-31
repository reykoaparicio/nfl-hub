import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchLeaders, searchPlayers } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague, type LeagueId } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { CFB_POWERHOUSE_IDS, getCfbBuildPool } from './cfbData'
import { copyShareText, todayKey, useGamesStats } from './gameData'
import { ovrToGrade } from './historicPlayers'
import { fetchLegendPhotos } from './legendPhotos'
import PlayerCareerSim from './PlayerCareerSim'
import type { SimTeam } from './careerSimEngine'
import {
  BUILD_POSITIONS,
  getArchetype,
  getBuildPool,
  type BuildPlayerCandidate,
  type BuildPosition,
  type TraitDef,
} from './buildPlayerData'

interface LockedTrait {
  player: BuildPlayerCandidate
  score: number
  headshot?: string
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const REROLL_LIMIT = 2

/** Builds a weighted 10-player deck (8 picks + 2 rerolls): ~28% historic legends, ~72% active stars. */
function dealBuildDeck(pos: BuildPosition, traitCount: number, league: LeagueId): BuildPlayerCandidate[] {
  const pool = league === 'cfb' ? getCfbBuildPool(pos) : getBuildPool(pos)
  const active = shuffle(pool.filter((p) => !p.isHistoric))
  const historic = shuffle(pool.filter((p) => p.isHistoric))
  const deck: BuildPlayerCandidate[] = []
  const total = traitCount + REROLL_LIMIT

  for (let i = 0; i < total; i++) {
    const pickHist = historic.length > 0 && (Math.random() < (league === 'cfb' ? 0.42 : 0.28) || active.length === 0)
    const next = pickHist ? historic.shift() : active.shift()
    if (next) deck.push(next)
  }
  return deck
}

function RadarChart({
  traits,
  values,
  accent,
}: {
  traits: TraitDef[]
  values: (number | null)[]
  accent: string
}) {
  const n = traits.length
  const cx = 145
  const cy = 132
  const maxR = 84
  const rings = [0.4, 0.65, 0.85, 1]

  const pt = (idx: number, ratio: number) => {
    const angle = (-90 + idx * (360 / n)) * (Math.PI / 180)
    return {
      x: cx + maxR * ratio * Math.cos(angle),
      y: cy + maxR * ratio * Math.sin(angle),
    }
  }

  const ringPoints = (r: number) =>
    traits.map((_, i) => {
      const p = pt(i, r)
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    }).join(' ')

  const dataPoly = traits
    .map((_, i) => {
      const v = values[i]
      // Map 50..99 into 0.2..1.0 so differences pop dramatically on the radar
      const ratio = v != null ? Math.max(0.2, Math.min(1, (v - 45) / 54)) : 0.16
      const p = pt(i, ratio)
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg className="bp-radar" viewBox="0 0 290 264" role="img" aria-label={`${n}-attribute player radar`}>
      {rings.map((r) => (
        <polygon
          key={r}
          points={ringPoints(r)}
          fill="none"
          stroke="#ffffff18"
          strokeWidth="1"
        />
      ))}
      {traits.map((_, i) => {
        const edge = pt(i, 1)
        return <line key={i} x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="#ffffff14" strokeWidth="1" />
      })}
      <polygon
        points={dataPoly}
        fill={accent}
        fillOpacity="0.24"
        stroke={accent}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {traits.map((tr, i) => {
        const v = values[i]
        const ratio = v != null ? Math.max(0.2, Math.min(1, (v - 45) / 54)) : 0.16
        const dot = pt(i, ratio)
        const lbl = pt(i, 1.27)
        return (
          <g key={tr.key}>
            {v != null && (
              <circle cx={dot.x} cy={dot.y} r="4" fill={accent} stroke="#0e1013" strokeWidth="1.5" />
            )}
            <text
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="bp-radar-lbl"
            >
              {tr.short}
            </text>
            {v != null && (
              <text
                x={lbl.x}
                y={lbl.y + 12}
                textAnchor="middle"
                dominantBaseline="middle"
                className="bp-radar-val"
                fill={accent}
              >
                {v}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function BuildPlayerGame() {
  const { league, isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()

  const [pos, setPos] = useState<BuildPosition | null>(null)
  const [deck, setDeck] = useState<BuildPlayerCandidate[]>([])
  const [deckIdx, setDeckIdx] = useState(0)
  const [rerollsLeft, setRerollsLeft] = useState(REROLL_LIMIT)
  const [locked, setLocked] = useState<Record<string, LockedTrait>>({})
  const [photos, setPhotos] = useState<Record<string, string>>({})
  const [customName, setCustomName] = useState('')
  const [copied, setCopied] = useState(false)
  const [careerStarted, setCareerStarted] = useState(false)
  const [viewingCareer, setViewingCareer] = useState(false)

  const leadersQ = useQuery({
    queryKey: ['leaders', league],
    queryFn: () => fetchLeaders(league),
    staleTime: 300_000,
  })

  // Quick headshot lookup from live leaders
  const leaderPhotos = useMemo(() => {
    const m = new Map<string, string>()
    for (const cat of leadersQ.data ?? []) {
      for (const l of cat.leaders) {
        if (l.headshot) m.set(l.name.toLowerCase(), l.headshot)
      }
    }
    return m
  }, [leadersQ.data])

  const allTeams = useMemo<SimTeam[]>(() => {
    const out: SimTeam[] = []
    for (const info of dir.values()) {
      if (isCfb && !CFB_POWERHOUSE_IDS.has(info.team.id)) continue
      out.push({
        id: info.team.id,
        abbr: info.team.abbr,
        name: info.team.name,
        logo: info.team.logo,
        color: info.team.color,
      })
    }
    if (out.length >= 6) return out
    return [...dir.values()].slice(0, 32).map((info) => ({
      id: info.team.id,
      abbr: info.team.abbr,
      name: info.team.name,
      logo: info.team.logo,
      color: info.team.color,
    }))
  }, [dir, isCfb])

  const teamByAbbr = useMemo(() => {
    const m = new Map<string, { logo: string; color: string; name: string }>()
    for (const info of dir.values()) {
      m.set(info.team.abbr, { logo: info.team.logo, color: info.team.color, name: info.team.name })
    }
    return m
  }, [dir])

  // Prefetch real portraits for the 7 players in the current deck (ESPN active search + Wikipedia legends)
  useEffect(() => {
    if (deck.length === 0) return
    let cancelled = false

    const loadAll = async () => {
      const next: Record<string, string> = {}
      const needWiki: { name: string; pos: string }[] = []

      // 1. Grab instant headshots from live leaders cache
      for (const p of deck) {
        const hit = leaderPhotos.get(p.name.toLowerCase())
        if (hit) next[p.name] = hit
      }

      // 2. For remaining active players, grab crisp ESPN headshots in parallel
      const remainingActive = deck.filter((p) => !p.isHistoric && !next[p.name])
      await Promise.all(
        remainingActive.map(async (p) => {
          try {
            const hits = await searchPlayers(p.name, league)
            const norm = (s: string) => s.toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z0-9]/g, '')
            const exact = hits.find((h) => norm(h.name) === norm(p.name)) ?? hits.find((h) => Boolean(h.headshot)) ?? hits[0]
            if (exact?.headshot) next[p.name] = exact.headshot
            else needWiki.push({ name: p.name, pos: p.posLabel })
          } catch {
            needWiki.push({ name: p.name, pos: p.posLabel })
          }
        }),
      )

      // 3. Batch-resolve all historic legends (+ any active fallback) via Wikipedia portrait resolver
      for (const p of deck) {
        if (p.isHistoric && !next[p.name]) needWiki.push({ name: p.name, pos: p.posLabel })
      }
      if (needWiki.length > 0) {
        const wikiMap = await fetchLegendPhotos(needWiki)
        for (const [k, v] of wikiMap.entries()) next[k] = v
      }

      if (!cancelled) setPhotos((cur) => ({ ...cur, ...next }))
    }

    void loadAll()
    return () => { cancelled = true }
  }, [deck, leaderPhotos, league])

  const posMeta = BUILD_POSITIONS.find((p) => p.id === pos) ?? null
  const totalTraits = posMeta?.traits.length ?? 8
  const filledCount = Object.keys(locked).length
  const finished = Boolean(posMeta && filledCount === totalTraits)
  const currentPlayer = !finished ? deck[deckIdx] ?? null : null

  const traitValues = posMeta
    ? posMeta.traits.map((t) => locked[t.key]?.score ?? null)
    : []
  const sourcePlayers = posMeta
    ? posMeta.traits.map((t) => locked[t.key]?.player.name ?? '')
    : []
  const filledScores = traitValues.filter((v): v is number => v != null)
  const avgOvr = filledScores.length > 0
    ? filledScores.reduce((a, b) => a + b, 0) / filledScores.length
    : null
  const overallGrade = avgOvr != null ? ovrToGrade(avgOvr) : null

  const startPosition = (nextPos: BuildPosition) => {
    const nextMeta = BUILD_POSITIONS.find((p) => p.id === nextPos)
    setPos(nextPos)
    setDeck(dealBuildDeck(nextPos, nextMeta?.traits.length ?? 8, league))
    setDeckIdx(0)
    setRerollsLeft(REROLL_LIMIT)
    setLocked({})
    setCustomName('')
    setCopied(false)
    setCareerStarted(false)
    setViewingCareer(false)
  }

  const handleAssignTrait = (traitIdx: number, traitKey: string) => {
    if (!currentPlayer || !posMeta || locked[traitKey]) return
    const score = currentPlayer.stats[traitIdx]
    const nextLocked: Record<string, LockedTrait> = {
      ...locked,
      [traitKey]: {
        player: currentPlayer,
        score,
        headshot: photos[currentPlayer.name] ?? leaderPhotos.get(currentPlayer.name.toLowerCase()),
      },
    }
    setLocked(nextLocked)
    setDeckIdx((i) => i + 1)
    if (score >= 99) {
      unlockAchievement(user?.uid, 'build_99trait', `99 ${posMeta.traits[traitIdx]?.label ?? 'Trait'} from ${currentPlayer.name}`)
    }

    const vals = Object.values(nextLocked).map((x) => x.score)
    if (vals.length === posMeta.traits.length) {
      const avgExact = vals.reduce((a, b) => a + b, 0) / vals.length
      const finalOvr = Math.round(avgExact)
      updateStats({
        buildDailyDone: todayKey(),
        ...(finalOvr > stats.buildBestOvr ? { buildBestOvr: finalOvr } : {}),
      })
      unlockAchievement(user?.uid, 'build_forge')
      if (avgExact >= 95) unlockAchievement(user?.uid, 'build_95ovr', `${avgExact.toFixed(1)} OVR ${posMeta.id}`)
    }
  }

  const handleReroll = () => {
    if (rerollsLeft <= 0 || finished || deckIdx + 1 >= deck.length) return
    setRerollsLeft((r) => r - 1)
    setDeckIdx((i) => i + 1)
  }

  const handleShare = async () => {
    if (!posMeta || !overallGrade || avgOvr == null) return
    const archetype = getArchetype(posMeta.id, filledScores)
    const title = customName.trim() || `My Built ${isCfb ? 'CFB' : 'NFL'} ${posMeta.title}`
    const lines = posMeta.traits.map((t) => {
      const item = locked[t.key]
      const g = item ? ovrToGrade(item.score).grade : '—'
      return `${t.short.padEnd(6)} ${item ? `${item.score} (${g}) · ${item.player.name}` : '—'}`
    })
    const ok = await copyShareText(
      `${title} — ${overallGrade.grade} (${avgOvr.toFixed(1)} OVR)\n${archetype}\n${lines.join('\n')}`,
    )
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  // Step 0: Choose Position to Build
  if (!posMeta) {
    return (
      <div className="card diff-gate">
        <div className="diff-head">
          <span className="games-eyebrow">
            {isCfb ? 'BUILD YOUR ULTIMATE CFB STAR' : 'BUILD YOUR ULTIMATE NFL PLAYER'}
          </span>
          <h2>Pick a Position to Build</h2>
          <p>
            {isCfb
              ? 'Roll 8 random college stars & Heisman legends and assign each one to an attribute to forge a 99-OVR monster.'
              : 'Roll 8 random NFL stars & legends and assign each one to an attribute to forge a 99-OVR monster.'}
          </p>
        </div>

        <div className="bp-pos-grid">
          {BUILD_POSITIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="bp-pos-card"
              style={{ '--bp-accent': p.accent } as React.CSSProperties}
              onClick={() => startPosition(p.id)}
            >
              <div className="bp-pos-top">
                <span className="bp-pos-badge">{p.id}</span>
                <div>
                  <h3>{p.title}</h3>
                  <small>{p.sub}</small>
                </div>
              </div>
              <div className="bp-pos-traits">
                {p.traits.map((t) => (
                  <span key={t.key}>{t.label}</span>
                ))}
              </div>
              <span className="bp-pos-go">Build {p.id} →</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const curTeam = currentPlayer ? teamByAbbr.get(currentPlayer.teamAbbr) : undefined
  const curColor = curTeam ? readableColor(curTeam.color) : posMeta.accent
  const curPhoto = currentPlayer
    ? photos[currentPlayer.name] ?? leaderPhotos.get(currentPlayer.name.toLowerCase())
    : undefined
  const archetype = finished ? getArchetype(posMeta.id, filledScores) : null
  const openCareerSim = () => {
    setCareerStarted(true)
    setViewingCareer(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="g-shell">
      {!viewingCareer && (
        <div className="g-toolbar">
          <div className="g-hud">
            <button
              type="button"
              className="prof-outline-btn"
              onClick={() => {
                setPos(null)
                setCareerStarted(false)
                setViewingCareer(false)
              }}
            >
              ‹ Change position ({posMeta.id})
            </button>
            <span className="g-pill">Attributes: <b className="num">{filledCount}/{totalTraits}</b></span>
            {overallGrade && avgOvr != null && (
              <span className="g-pill">
                OVR:{' '}
                <span className={`grade-chip grade-${overallGrade.tier}`}>
                  {overallGrade.grade} <small className="num">{avgOvr.toFixed(1)}</small>
                </span>
              </span>
            )}
          </div>

          <div className="g-hud">
            {finished && (
              <button
                type="button"
                className="signin-btn"
                onClick={openCareerSim}
              >
                {careerStarted ? 'View season results →' : 'Simulate season →'}
              </button>
            )}
            <button
              type="button"
              className="prof-outline-btn"
              onClick={() => startPosition(posMeta.id)}
            >
              Start over
            </button>
          </div>
        </div>
      )}

      {finished && careerStarted && (
        <div style={{ display: viewingCareer ? 'block' : 'none' }}>
          <PlayerCareerSim
            posMeta={posMeta}
            playerName={customName.trim() || `My Built ${posMeta.id}`}
            baseAttrs={filledScores}
            sourcePlayers={sourcePlayers}
            allTeams={allTeams}
            onBackToCard={() => setViewingCareer(false)}
            onNewPlayer={() => startPosition(posMeta.id)}
          />
        </div>
      )}

      <div className="bp-layout" style={{ display: viewingCareer ? 'none' : undefined }}>
        {/* Left: Current Player Reveal + Separate Live Radar OR Completed Ultimate Player Card */}
        <div className="bp-left-col">
          {!finished && currentPlayer ? (
            <>
              <div
                className={`card bp-reveal ${currentPlayer.isHistoric ? 'historic' : ''}`}
                style={{
                  borderColor: `${curColor}66`,
                  background: `radial-gradient(circle at 50% 0%, ${curColor}32, transparent 62%), var(--card)`,
                }}
              >
                <div className="bp-rev-top">
                  <span className="bp-round-pill">ROUND {filledCount + 1} OF {totalTraits}</span>
                  <span className={`dc-era-tag ${currentPlayer.isHistoric ? 'hist' : 'act'}`}>
                    {currentPlayer.isHistoric
                      ? (isCfb ? 'CFB LEGEND' : 'HISTORIC LEGEND')
                      : (isCfb ? 'COLLEGE STAR' : 'ACTIVE STAR')}
                  </span>
                </div>

                <div className="bp-rev-pic">
                  <Avatar
                    name={currentPlayer.name}
                    jersey=""
                    headshot={curPhoto}
                    teamColor={currentPlayer.isHistoric ? '#f5c542' : curColor}
                  />
                  {curTeam?.logo && (
                    <img src={curTeam.logo} alt={currentPlayer.teamAbbr} width={28} height={28} className="bp-rev-logo" />
                  )}
                </div>

                <h2>{currentPlayer.name}</h2>
                <small className="bp-rev-sub">
                  {currentPlayer.posLabel} · {curTeam?.name ?? currentPlayer.teamAbbr}
                </small>

                <p className="bp-rev-prompt">
                  Pick an open <b>{posMeta.title}</b> attribute on the right to steal from <b>{currentPlayer.name}</b> →
                </p>

                <button
                  type="button"
                  className="prof-outline-btn bp-reroll-btn"
                  disabled={rerollsLeft <= 0 || deckIdx + 1 >= deck.length}
                  onClick={handleReroll}
                >
                  Skip / Reroll player ({rerollsLeft} left)
                </button>
              </div>

              <div className="card bp-radar-card">
                <div className="sim-sec-head">
                  <h3 className="sim-h">Your {posMeta.id} Radar</h3>
                  <small className="sim-po-summary">{filledCount}/{totalTraits} locked</small>
                </div>
                <RadarChart traits={posMeta.traits} values={traitValues} accent={posMeta.accent} />
              </div>
            </>
          ) : (
            <div
              className="card bp-final-card"
              style={{
                borderColor: `${posMeta.accent}88`,
                background: `radial-gradient(circle at 50% 0%, ${posMeta.accent}2c, transparent 58%), var(--card)`,
              }}
            >
              <div className="bp-final-head">
                <div>
                  <span className="wl-eyebrow">YOUR CUSTOM {isCfb ? 'CFB' : 'NFL'} {posMeta.title.toUpperCase()}</span>
                  <input
                    type="text"
                    className="bp-name-input"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={`Name your ${posMeta.id}…`}
                    maxLength={28}
                    aria-label="Custom player name"
                  />
                  {archetype && <div className="bp-archetype">{archetype}</div>}
                </div>
                {overallGrade && avgOvr != null && (
                  <div className={`final-grade-badge grade-${overallGrade.tier}`}>
                    <b>{overallGrade.grade}</b>
                    <small>{avgOvr.toFixed(1)} OVR</small>
                  </div>
                )}
              </div>

              <RadarChart traits={posMeta.traits} values={traitValues} accent={posMeta.accent} />

              <p className="bp-ready-note">
                {isCfb
                  ? 'Ready for kickoff? Commit to a CFB powerhouse, make key in-season calls, and chase the Heisman & Greatest Season Ever.'
                  : 'Ready for kickoff? Pick your NFL team, make key in-season calls, and compete for the Greatest Season Ever.'}
              </p>

              <div className="wheel-done-btns">
                <button
                  type="button"
                  className="signin-btn"
                  onClick={() => {
                    setCareerStarted(true)
                    setViewingCareer(true)
                  }}
                >
                  {careerStarted ? 'View season results →' : 'Simulate season →'}
                </button>
                <button type="button" className="prof-outline-btn" onClick={handleShare}>
                  {copied ? '✓ Copied!' : 'Share player'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: 6 Trait Blueprint Slots */}
        <div className="card bp-traits-panel">
          <div className="sim-sec-head">
            <h3 className="sim-h">{posMeta.title} Blueprint</h3>
            <small className="sim-po-summary">
              {finished ? `All ${totalTraits} attributes locked` : 'Tap any open attribute'}
            </small>
          </div>

          <div className="bp-trait-list">
            {posMeta.traits.map((tr, idx) => {
              const item = locked[tr.key]
              const grade = item ? ovrToGrade(item.score) : null
              const tInfo = item ? teamByAbbr.get(item.player.teamAbbr) : undefined
              const color = tInfo ? readableColor(tInfo.color) : posMeta.accent
              const canPick = Boolean(!item && currentPlayer && !finished)

              return (
                <button
                  key={tr.key}
                  type="button"
                  className={`bp-trait-slot ${item ? 'locked' : ''} ${canPick ? 'open' : ''}`}
                  disabled={!canPick}
                  style={{ '--slot-color': posMeta.accent } as React.CSSProperties}
                  onClick={() => handleAssignTrait(idx, tr.key)}
                >
                  <div className="bp-tr-left">
                    <span className="bp-tr-code">{tr.short}</span>
                    <div>
                      <b>{tr.label}</b>
                      <small>{item ? `${item.player.name} (${item.player.teamAbbr})` : tr.desc}</small>
                    </div>
                  </div>

                  {item && grade ? (
                    <div className="bp-tr-right">
                      <Avatar
                        name={item.player.name}
                        jersey=""
                        headshot={item.headshot ?? photos[item.player.name]}
                        teamColor={item.player.isHistoric ? '#f5c542' : color}
                      />
                      <span className={`grade-chip grade-${grade.tier}`}>
                        {grade.grade} <small className="num">{item.score}</small>
                      </span>
                    </div>
                  ) : (
                    <span className="bp-tr-cta">
                      {canPick ? `Take from ${currentPlayer?.name.split(' ').slice(-1)[0]}` : 'Open'}
                    </span>
                  )}

                  {item && (
                    <div className="bp-tr-bar" aria-hidden="true">
                      <span style={{ width: `${Math.max(12, item.score)}%`, background: grade?.tier === 'ap' ? '#f5c542' : posMeta.accent }} />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
