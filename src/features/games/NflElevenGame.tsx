import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchLeaders, fetchRoster, type RosterPlayer, type Team } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import Avatar from '../game/Avatar'
import { CFB_HISTORIC_PLAYERS, CFB_POWERHOUSE_IDS, CFB_TRANSFER_LEGENDS } from './cfbData'
import {
  ROLE_HINT,
  copyShareText,
  flattenRoster,
  hashSeed,
  matchesRole,
  todayKey,
  useGamesStats,
  type SlotRole,
} from './gameData'
import { GRID_LEGENDS } from './gridPlayers'
import { HISTORIC_PLAYERS, ovrToGrade, type GradeInfo } from './historicPlayers'
import { fetchLegendPhotos } from './legendPhotos'
import SeasonSimulator, { type SimStarter } from './SeasonSimulator'

interface FieldSlotDef {
  id: string
  role: SlotRole
  label: string
  group: 'offense' | 'defense'
  row: number
}

const SLOTS: FieldSlotDef[] = [
  { id: 'wr1', role: 'WR', label: 'WR', group: 'offense', row: 1 },
  { id: 'te', role: 'TE', label: 'TE', group: 'offense', row: 1 },
  { id: 'wr2', role: 'WR', label: 'WR', group: 'offense', row: 1 },
  { id: 'qb', role: 'QB', label: 'QB', group: 'offense', row: 2 },
  { id: 'rb', role: 'RB', label: 'RB', group: 'offense', row: 2 },
  { id: 'dl1', role: 'DL', label: 'DL', group: 'defense', row: 3 },
  { id: 'dl2', role: 'DL', label: 'DL', group: 'defense', row: 3 },
  { id: 'lb1', role: 'LB', label: 'LB', group: 'defense', row: 4 },
  { id: 'lb2', role: 'LB', label: 'LB', group: 'defense', row: 4 },
  { id: 'cb', role: 'CB', label: 'CB', group: 'defense', row: 5 },
  { id: 's', role: 'S', label: 'S', group: 'defense', row: 5 },
]

const ITEM_H = 92
const VIEW_H = 240
const CENTER_OFFSET = (VIEW_H - ITEM_H) / 2
const STOP_INDEX = 31 // all 32 NFL teams cycle through the reel before landing on index 31
const SPIN_MS = 2500

interface DraftOption {
  id: string
  name: string
  pos: string
  jersey: string
  headshot?: string
  meta: string
  isHistoric: boolean
  gradeInfo: GradeInfo
}

interface DraftedPick {
  player: DraftOption
  team: Team
}

type Phase = 'spin' | 'spinning' | 'pick-slot' | 'pick-player' | 'done'

function shuffleRandom<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function pickDraftHand(allHistoric: DraftOption[], allActive: DraftOption[]): DraftOption[] {
  const hist = shuffleRandom(allHistoric)
  // Strictly separate pictured active players from unpictured walk-ons/backups
  const actWithPhoto = shuffleRandom(allActive.filter((a) => Boolean(a.headshot)))
  const actNoPhoto = shuffleRandom(allActive.filter((a) => !a.headshot))
  const picked: DraftOption[] = []

  // Historic legends are rare pulls (~30% chance per pick: 26% for 1 legend, 4% for 2, 70% active-only)
  const roll = Math.random()
  const wantHistoric = hist.length > 0 ? Math.min(hist.length, roll < 0.04 ? 2 : roll < 0.30 ? 1 : 0) : 0

  picked.push(...hist.slice(0, wantHistoric))
  picked.push(...actWithPhoto.slice(0, 3 - picked.length))

  // Fill any remaining slots from pictured players (extra pictured actives -> legends) BEFORE ever touching unpictured backups
  const remainder = [...actWithPhoto, ...hist, ...actNoPhoto].filter(
    (c) => !picked.some((p) => p.id === c.id),
  )
  while (picked.length < 3 && remainder.length > 0) {
    picked.push(remainder.shift()!)
  }
  return shuffleRandom(picked)
}

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Computes a realistic overall rating (70-98) for an active roster player using live NFL leader ranks + experience. */
function rateActivePlayer(p: RosterPlayer, leaderRankById: Map<string, number>, isStarName: boolean): GradeInfo {
  const bestRank = leaderRankById.get(p.id)
  if (bestRank != null) {
    // Top-10 live NFL stat leaders earn A- to A+
    const ovr = bestRank === 1 ? 97 : bestRank <= 3 ? 95 : bestRank <= 6 ? 92 : 89
    return ovrToGrade(ovr)
  }
  if (isStarName) {
    const bump = hashSeed(p.name) % 5
    return ovrToGrade(86 + bump) // B+ to A-
  }
  const exp = p.experience ?? 0
  const jitter = hashSeed(p.id || p.name) % 6
  if (exp >= 6) return ovrToGrade(80 + jitter) // B to B+
  if (exp >= 3) return ovrToGrade(77 + jitter) // B- to B
  if (exp >= 1) return ovrToGrade(73 + jitter) // C+ to B-
  return ovrToGrade(70 + jitter) // C to C+
}

function SlotReel({
  strip,
  offsetY,
  spinning,
  lockedTeam,
  disabled,
  onPull,
}: {
  strip: Team[]
  offsetY: number
  spinning: boolean
  lockedTeam: Team | null
  disabled: boolean
  onPull: () => void
}) {
  const accent = lockedTeam ? readableColor(lockedTeam.color) : 'var(--accent)'

  return (
    <div className={`slot-machine ${spinning ? 'spinning' : ''} ${lockedTeam ? 'locked' : ''}`}>
      <div className="slot-marquee" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="slot-bulb" style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>

      <div className="slot-body">
        <div
          className="slot-window"
          style={{ '--slot-accent': accent } as React.CSSProperties}
          role="region"
          aria-label="NFL Team Slot Reel"
        >
          <div className="slot-shade top" aria-hidden="true" />
          <div className="slot-shade bottom" aria-hidden="true" />
          <div className="slot-payline" aria-hidden="true">
            <span className="slot-arrow left" />
            <span className="slot-arrow right" />
          </div>

          <div
            className="slot-track"
            style={{
              transform: `translate3d(0, ${offsetY}px, 0)`,
              transition: spinning
                ? `transform ${SPIN_MS}ms cubic-bezier(0.08, 0.85, 0.14, 1)`
                : 'none',
            }}
          >
            {strip.map((t, idx) => {
              const c = readableColor(t.color)
              const isWinner = Boolean(lockedTeam && !spinning && idx === STOP_INDEX)
              return (
                <div
                  key={`${t.id}-${idx}`}
                  className={`slot-item ${isWinner ? 'win' : ''}`}
                  style={{
                    height: `${ITEM_H}px`,
                    background: `linear-gradient(90deg, ${c}26, rgba(14,16,19,.85) 55%, ${c}18)`,
                  }}
                >
                  <img src={t.logo} alt={t.name} width={52} height={52} />
                  <div className="slot-item-txt">
                    <b>{t.abbr}</b>
                    <span>{t.name}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <button
          type="button"
          className={`slot-lever ${spinning ? 'pulled' : ''}`}
          disabled={disabled}
          onClick={onPull}
          title="Pull slot lever"
          aria-label="Pull slot lever to spin"
        >
          <span className="lever-shaft" />
          <span className="lever-knob" />
        </button>
      </div>
    </div>
  )
}

export default function NflElevenGame() {
  const { league, isCfb } = useLeague()
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { stats, updateStats } = useGamesStats()

  const historicPool = isCfb ? CFB_HISTORIC_PLAYERS : HISTORIC_PLAYERS
  const legendsPool = isCfb ? CFB_TRANSFER_LEGENDS : GRID_LEGENDS

  const leadersQ = useQuery({
    queryKey: ['leaders', league],
    queryFn: () => fetchLeaders(league),
    staleTime: 300_000,
  })

  // Map athleteId -> best current league stat rank (1..10) so active superstars grade A/A+
  const leaderRankById = useMemo(() => {
    const map = new Map<string, number>()
    for (const cat of leadersQ.data ?? []) {
      cat.leaders.forEach((l, idx) => {
        const rank = idx + 1
        const prev = map.get(l.id)
        if (prev == null || rank < prev) map.set(l.id, rank)
      })
    }
    return map
  }, [leadersQ.data])

  const starNames = useMemo(() => {
    const s = new Set<string>()
    for (const l of legendsPool) s.add(normalizeName(l.name))
    return s
  }, [legendsPool])

  const allTeams = useMemo(() => {
    const all = [...dir.values()].map((x) => x.team)
    if (!isCfb) return all.sort((a, b) => a.id.localeCompare(b.id))
    const powerhouses = all.filter((t) => CFB_POWERHOUSE_IDS.has(t.id))
    const base = powerhouses.length >= 16 ? powerhouses : all.slice(0, 32)
    return base.sort((a, b) => a.id.localeCompare(b.id))
  }, [dir, isCfb])

  const [strip, setStrip] = useState<Team[]>([])
  const [offsetY, setOffsetY] = useState(CENTER_OFFSET - ITEM_H)
  const [phase, setPhase] = useState<Phase>('spin')
  const [landedTeam, setLandedTeam] = useState<Team | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<FieldSlotDef | null>(null)
  const [choices, setChoices] = useState<DraftOption[]>([])
  const [loadingChoices, setLoadingChoices] = useState(false)
  const [lineup, setLineup] = useState<Record<string, DraftedPick>>({})
  const [simStarted, setSimStarted] = useState(false)
  const [simulating, setSimulating] = useState(false)
  const [showTrophies, setShowTrophies] = useState(false)
  const [copied, setCopied] = useState(false)
  const spinTimerRef = useRef<number | null>(null)

  const displayStrip = useMemo(() => {
    if (strip.length > 0) return strip
    return allTeams.slice(0, 5)
  }, [strip, allTeams])

  useEffect(() => {
    return () => {
      if (spinTimerRef.current != null) window.clearTimeout(spinTimerRef.current)
    }
  }, [])

  const draftedPicks = Object.values(lineup)
  const draftedCount = draftedPicks.length
  const usedNames = useMemo(
    () => new Set(draftedPicks.map((p) => normalizeName(p.player.name))),
    [draftedPicks],
  )

  const avgOvr = draftedCount > 0
    ? draftedPicks.reduce((sum, p) => sum + p.player.gradeInfo.ovr, 0) / draftedCount
    : null
  const teamGrade = avgOvr != null ? ovrToGrade(avgOvr) : null

  const pullSlot = () => {
    if (allTeams.length < 6 || phase !== 'spin') return

    const shuffledAll = shuffleRandom(allTeams)
    const nextStrip = [...shuffledAll]
    while (nextStrip.length < STOP_INDEX + 3) {
      nextStrip.push(...shuffleRandom(allTeams))
    }
    const trimmed = nextStrip.slice(0, STOP_INDEX + 3)
    const winner = trimmed[STOP_INDEX]

    setStrip(trimmed)
    setLandedTeam(null)
    setSelectedSlot(null)
    setChoices([])
    setOffsetY(CENTER_OFFSET - ITEM_H)

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPhase('spinning')
        setOffsetY(CENTER_OFFSET - STOP_INDEX * ITEM_H)
      })
    })

    if (spinTimerRef.current != null) window.clearTimeout(spinTimerRef.current)
    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null
      setLandedTeam(winner)
      setPhase('pick-slot')
    }, SPIN_MS + 80)
  }

  const handleSelectSlot = async (slot: FieldSlotDef) => {
    if (phase !== 'pick-slot' || !landedTeam || lineup[slot.id]) return
    setSelectedSlot(slot)
    setPhase('pick-player')
    setLoadingChoices(true)
    setChoices([])

    try {
      const roster = await fetchRoster(landedTeam.id, league).catch(() => undefined)
      const histByNorm = new Map(historicPool.map((h) => [normalizeName(h.name), h]))

      const activeMatches = flattenRoster(roster)
        .filter((p) => matchesRole(p.position, slot.role) && !usedNames.has(normalizeName(p.name)))
        .map<DraftOption>((p) => {
          const histOverride = histByNorm.get(normalizeName(p.name))
          const gradeInfo = histOverride
            ? ovrToGrade(histOverride.ovr)
            : rateActivePlayer(p, leaderRankById, starNames.has(normalizeName(p.name)))
          return {
            id: `active:${p.id}`,
            name: p.name,
            pos: p.position || slot.label,
            jersey: p.jersey || '',
            headshot: p.headshot,
            meta: [
              p.jersey && `#${p.jersey}`,
              p.age && `Age ${p.age}`,
              p.college,
            ].filter(Boolean).join(' · ') || 'Active Roster',
            isHistoric: false,
            gradeInfo,
          }
        })

      const activeNorms = new Set(activeMatches.map((a) => normalizeName(a.name)))

      // Historic Legends who played this position for this franchise/school
      const historicMatches = historicPool
        .filter(
          (h) =>
            h.teams.includes(landedTeam.id) &&
            h.pos === slot.role &&
            !usedNames.has(normalizeName(h.name)) &&
            !activeNorms.has(normalizeName(h.name)),
        )
        .map<DraftOption>((h) => ({
          id: h.id,
          name: h.name,
          pos: h.pos,
          jersey: h.jersey,
          meta: h.era,
          isHistoric: true,
          gradeInfo: ovrToGrade(h.ovr),
        }))

      const seenNorms = new Set([...activeNorms, ...historicMatches.map((h) => normalizeName(h.name))])

      // Additional multi-team franchise veterans / transfer stars
      const extraHistoric = legendsPool
        .filter(
          (l) =>
            l.name !== 'Corey Dillon' &&
            l.teams.includes(landedTeam.id) &&
            matchesRole(l.pos, slot.role) &&
            !usedNames.has(normalizeName(l.name)) &&
            !seenNorms.has(normalizeName(l.name)),
        )
        .map<DraftOption>((l) => {
          const ovr = 83 + (hashSeed(l.name) % 7) // B+ to A-
          return {
            id: l.id,
            name: l.name,
            pos: l.pos,
            jersey: '',
            meta: `${landedTeam.abbr} ${isCfb ? 'Program Alumnus' : 'Franchise Alumnus'}`,
            isHistoric: true,
            gradeInfo: ovrToGrade(ovr),
          }
        })

      const picked = pickDraftHand([...historicMatches, ...extraHistoric], activeMatches)

      let finalChoices: DraftOption[]
      if (picked.length === 0) {
        const unused = flattenRoster(roster).filter((p) => !usedNames.has(normalizeName(p.name)))
        const ordered = [
          ...shuffleRandom(unused.filter((p) => Boolean(p.headshot))),
          ...shuffleRandom(unused.filter((p) => !p.headshot)),
        ]
        finalChoices = ordered
          .slice(0, 3)
          .map<DraftOption>((p) => ({
            id: `any:${p.id}`,
            name: p.name,
            pos: p.position || slot.label,
            jersey: p.jersey || '',
            headshot: p.headshot,
            meta: `${p.position} · ${landedTeam.abbr} Roster`,
            isHistoric: false,
            gradeInfo: rateActivePlayer(p, leaderRankById, false),
          }))
      } else {
        finalChoices = picked
      }

      // Resolve real portraits for any historic/retired options lacking a headshot
      const needPhotos = finalChoices.filter((c) => !c.headshot)
      if (needPhotos.length > 0) {
        const photos = await fetchLegendPhotos(needPhotos.map((c) => ({ name: c.name, pos: c.pos })))
        finalChoices = finalChoices.map((c) => (c.headshot ? c : { ...c, headshot: photos.get(c.name) }))
      }

      setChoices(finalChoices)
    } finally {
      setLoadingChoices(false)
    }
  }

  const handleDraftChoice = (opt: DraftOption) => {
    if (!selectedSlot || !landedTeam) return
    const nextLineup: Record<string, DraftedPick> = {
      ...lineup,
      [selectedSlot.id]: { player: opt, team: landedTeam },
    }
    setLineup(nextLineup)
    setSelectedSlot(null)
    setChoices([])
    setLandedTeam(null)

    const count = Object.keys(nextLineup).length
    if (count > stats.elevenBest) updateStats({ elevenBest: count })
    if (count >= SLOTS.length) {
      setPhase('done')
      updateStats({ elevenDailyDone: todayKey(), elevenBest: SLOTS.length })
      unlockAchievement(user?.uid, 'eleven_draft')
      const picksList = Object.values(nextLineup)
      const draftAvg = picksList.reduce((sum, p) => sum + p.player.gradeInfo.ovr, 0) / picksList.length
      if (draftAvg >= 88) unlockAchievement(user?.uid, 'eleven_a_squad', `${draftAvg.toFixed(1)} OVR squad`)
      const histCount = picksList.filter((p) => p.player.isHistoric).length
      if (histCount >= 3) unlockAchievement(user?.uid, 'eleven_legends', `${histCount} Historic Legends drafted`)
    } else {
      setPhase('spin')
    }
  }

  const handleReset = () => {
    if (spinTimerRef.current != null) window.clearTimeout(spinTimerRef.current)
    setLineup({})
    setLandedTeam(null)
    setSelectedSlot(null)
    setChoices([])
    setStrip([])
    setOffsetY(CENTER_OFFSET - ITEM_H)
    setPhase('spin')
    setSimStarted(false)
    setSimulating(false)
    setCopied(false)
  }

  const handleShare = async () => {
    const lines = SLOTS.map((s) => {
      const p = lineup[s.id]
      return `${s.label.padEnd(3)} · ${p ? `[${p.player.gradeInfo.grade}] ${p.player.name} (${p.team.abbr})` : '—'}`
    })
    const summary = teamGrade ? `Team Grade: ${teamGrade.grade} (${avgOvr!.toFixed(1)} OVR)` : ''
    const ok = await copyShareText(`My ${isCfb ? 'CFB' : 'NFL'} Starting 11 (Slot Draft)\n${summary}\n${lines.join('\n')}`)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const simStarters = useMemo<SimStarter[]>(
    () =>
      SLOTS.flatMap((slot) => {
        const pick = lineup[slot.id]
        if (!pick) return []
        return [
          {
            slotId: slot.id,
            role: slot.role,
            group: slot.group,
            name: pick.player.name,
            jersey: pick.player.jersey,
            headshot: pick.player.headshot,
            team: pick.team,
            gradeInfo: pick.player.gradeInfo,
            isHistoric: pick.player.isHistoric,
          },
        ]
      }),
    [lineup],
  )

  const simTeamInfos = useMemo(() => {
    const all = [...dir.values()]
    if (!isCfb) return all
    const powerhouses = all.filter((x) => CFB_POWERHOUSE_IDS.has(x.team.id))
    return powerhouses.length >= 12 ? powerhouses : all
  }, [dir, isCfb])

  if (allTeams.length < 6) return <p className="msg">Loading {isCfb ? 'CFB powerhouses' : 'NFL teams'}…</p>

  const rows = [1, 2, 3, 4, 5]
  const landedColor = landedTeam ? readableColor(landedTeam.color) : 'var(--accent)'

  const openSim = () => {
    setSimStarted(true)
    setSimulating(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      {simStarted && phase === 'done' && simStarters.length === SLOTS.length && (
        <div style={{ display: simulating ? 'block' : 'none' }}>
          <SeasonSimulator
            starters={simStarters}
            teamInfos={simTeamInfos}
            onBackToField={() => setSimulating(false)}
            onNewDraft={handleReset}
          />
        </div>
      )}
      <div className="g-shell" style={{ display: simulating ? 'none' : undefined }}>
      <div className="g-toolbar">
        <div className="g-hud">
          <span className="g-pill">Drafted: <b className="num">{draftedCount}/11</b></span>
          {teamGrade && avgOvr != null && (
            <span className="g-pill">
              Squad Grade:{' '}
              <span className={`grade-chip grade-${teamGrade.tier}`}>{teamGrade.grade}</span>
              <small className="num">({avgOvr.toFixed(1)})</small>
            </span>
          )}
          <span className="g-pill">
            Step:{' '}
            <b>
              {phase === 'spin' && '1. Spin the team slot'}
              {phase === 'spinning' && `Rolling ${allTeams.length} ${isCfb ? 'powerhouses' : 'teams'}…`}
              {phase === 'pick-slot' && '2. Pick an open position'}
              {phase === 'pick-player' && '3. Draft 1 of 3 players'}
              {phase === 'done' && 'Lineup complete!'}
            </b>
          </span>
        </div>

        <div className="g-hud">
          {stats.savedDrafts.length > 0 && (
            <button
              type="button"
              className="prof-outline-btn trophy-btn"
              onClick={() => setShowTrophies(true)}
            >
              🏆 Trophy Case ({stats.savedDrafts.length})
            </button>
          )}
          {phase === 'done' && (
            <>
              <button type="button" className="signin-btn" onClick={openSim}>
                {simStarted ? 'View Season Result →' : isCfb ? 'Simulate 16-0 CFP Season →' : 'Simulate 20-0 Season →'}
              </button>
              <button type="button" className="prof-outline-btn" onClick={handleShare}>
                {copied ? '✓ Copied lineup!' : 'Share lineup'}
              </button>
            </>
          )}
          <button
            type="button"
            className="prof-outline-btn"
            onClick={handleReset}
          >
            New draft
          </button>
        </div>
      </div>

      <div className="wheel-layout">
        {/* Left: Betting-Style NFL Team Slot Reel */}
        <div className="card wheel-panel">
          <SlotReel
            strip={displayStrip}
            offsetY={offsetY}
            spinning={phase === 'spinning'}
            lockedTeam={landedTeam}
            disabled={phase !== 'spin'}
            onPull={pullSlot}
          />

          {phase === 'spin' && (
            <div className="wheel-status">
              <h3>Pick #{draftedCount + 1} of 11</h3>
              <p>
                {isCfb
                  ? 'Pull the lever or hit Spin to roll 32 CFB powerhouses, pick a position, and draft from Heisman legends & active stars.'
                  : 'Pull the lever or hit Spin to roll all 32 NFL teams, pick a position, and draft from historic & active stars.'}
              </p>
              <button type="button" className="signin-btn wheel-spin-cta" onClick={pullSlot}>
                Spin Slot Reel
              </button>
            </div>
          )}

          {phase === 'spinning' && (
            <div className="wheel-status">
              <h3>{isCfb ? 'Rolling 32 CFB Powerhouses…' : 'Rolling All 32 NFL Teams…'}</h3>
              <p>Locking in your next {isCfb ? 'program' : 'franchise'}…</p>
            </div>
          )}

          {(phase === 'pick-slot' || phase === 'pick-player') && landedTeam && (
            <div
              className="wheel-landed"
              style={{
                borderColor: `${landedColor}88`,
                background: `linear-gradient(135deg, ${landedColor}33, var(--bg) 70%)`,
              }}
            >
              <img src={landedTeam.logo} alt={landedTeam.name} width={48} height={48} />
              <div>
                <span className="wl-eyebrow">LOCKED IN</span>
                <h3>{landedTeam.name}</h3>
                <small>
                  {phase === 'pick-slot'
                    ? 'Tap any glowing position on the field →'
                    : `Pick 1 of 3 ${selectedSlot?.label ?? ''} options`}
                </small>
              </div>
            </div>
          )}

          {phase === 'done' && teamGrade && avgOvr != null && (
            <div className="wheel-status done">
              <span className="wl-eyebrow">STARTING 11 COMPLETE</span>
              <div className={`final-grade-badge grade-${teamGrade.tier}`}>
                <b>{teamGrade.grade}</b>
                <small>{avgOvr.toFixed(1)} OVR</small>
              </div>
              <h3>Your Squad is Locked!</h3>
              <p>
                Drafted across <b>{new Set(draftedPicks.map((p) => p.team.id)).size}</b> {isCfb ? 'programs' : 'franchises'} ·{' '}
                <b>{draftedPicks.filter((p) => p.player.isHistoric).length}</b> {isCfb ? 'CFB Legends' : 'Historic Legends'}
              </p>
              <div className="wheel-done-btns">
                <button type="button" className="signin-btn wheel-spin-cta" onClick={openSim}>
                  {simStarted ? 'View Season Result →' : isCfb ? 'Simulate 16-0 CFP Season →' : 'Simulate 20-0 Season →'}
                </button>
                <button type="button" className="prof-outline-btn" onClick={handleShare}>
                  {copied ? '✓ Copied!' : 'Share lineup'}
                </button>
                <button type="button" className="prof-outline-btn" onClick={handleReset}>
                  Draft again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: 11-Man NFL Starting Lineup Field */}
        <div className="pitch-card">
          <div className="pitch-endzone top">OFFENSE · 5 STARTERS</div>

          {rows.map((r) => {
            const items = SLOTS.filter((s) => s.row === r)
            return (
              <div key={r}>
                {r === 3 && (
                  <div className="pitch-los">
                    <span>LINE OF SCRIMMAGE · 50 YD</span>
                  </div>
                )}
                <div className="pitch-row">
                  {items.map((slot) => {
                    const pick = lineup[slot.id]
                    const isOpen = !pick
                    const canSelect = phase === 'pick-slot' && isOpen
                    const color = pick ? readableColor(pick.team.color) : landedColor

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={`pitch-slot ${pick ? 'solved' : ''} ${canSelect ? 'ready' : ''}`}
                        disabled={!canSelect}
                        onClick={() => { void handleSelectSlot(slot) }}
                        style={{ '--slot-color': color } as React.CSSProperties}
                      >
                        <span className="ps-pos">{slot.label}</span>
                        {pick && (
                          <span className={`ps-grade grade-chip grade-${pick.player.gradeInfo.tier}`}>
                            {pick.player.gradeInfo.grade}
                          </span>
                        )}
                        {pick ? (
                          <>
                            <div className="ps-player">
                              <Avatar
                                name={pick.player.name}
                                jersey={pick.player.jersey}
                                headshot={pick.player.headshot}
                                teamColor={color}
                              />
                              <img src={pick.team.logo} alt="" width={18} height={18} className="ps-mini-logo" />
                            </div>
                            <span className="ps-name">{pick.player.name}</span>
                            <span className="ps-sub">
                              {pick.player.isHistoric ? 'Historic' : pick.player.jersey ? `#${pick.player.jersey}` : pick.player.pos} · {pick.team.abbr}
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="ps-empty-ring">
                              {canSelect && landedTeam ? (
                                <img src={landedTeam.logo} alt="" width={28} height={28} className="ps-ghost-logo" />
                              ) : (
                                <span>{slot.label}</span>
                              )}
                            </div>
                            <span className="ps-name">{ROLE_HINT[slot.role].split(' ')[0]}</span>
                            <span className="ps-sub">{canSelect ? `Draft ${landedTeam?.abbr}` : 'Open spot'}</span>
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}

          <div className="pitch-endzone bottom">DEFENSE · 6 STARTERS</div>
        </div>
      </div>

      {/* Step 3 Modal: Pick 1 of 3 players (active + historic) with Letter Grade Rankings */}
      {phase === 'pick-player' && landedTeam && selectedSlot && (
        <div className="palette-backdrop">
          <div
            className="palette draft-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Choose ${selectedSlot.label} from ${landedTeam.name}`}
          >
            <div className="gp-head" style={{ borderBottomColor: `${landedColor}66` }}>
              <img src={landedTeam.logo} alt={landedTeam.name} width={38} height={38} />
              <div>
                <b>Draft your {selectedSlot.label} ({ROLE_HINT[selectedSlot.role]})</b>
                <small>Choose 1 of 3 players who played {selectedSlot.label} for the {landedTeam.name}</small>
              </div>
            </div>

            <div className="draft-choices-body">
              {loadingChoices ? (
                <p className="msg">Scouting {landedTeam.name} {selectedSlot.label}s…</p>
              ) : (
                <div className="draft-three">
                  {choices.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`draft-card ${opt.isHistoric ? 'historic' : ''}`}
                      style={{ '--slot-color': landedColor } as React.CSSProperties}
                      onClick={() => handleDraftChoice(opt)}
                    >
                      <div className="dc-top-row">
                        <span className={`dc-era-tag ${opt.isHistoric ? 'hist' : 'act'}`}>
                          {opt.isHistoric ? 'HISTORIC' : 'ACTIVE'}
                        </span>
                        <span className={`dc-grade grade-chip grade-${opt.gradeInfo.tier}`}>
                          {opt.gradeInfo.grade}
                          <small className="num">{opt.gradeInfo.ovr}</small>
                        </span>
                      </div>
                      <div className="dc-avatar">
                        <Avatar
                          name={opt.name}
                          jersey={opt.jersey}
                          headshot={opt.headshot}
                          teamColor={opt.isHistoric ? '#f5c542' : landedColor}
                        />
                      </div>
                      <b>{opt.name}</b>
                      <small className="dc-meta">{opt.meta}</small>
                      <span className="dc-cta">Draft {opt.gradeInfo.grade}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Saved Championship Drafts Trophy Case Modal */}
      {showTrophies && (
        <div className="palette-backdrop" onMouseDown={() => setShowTrophies(false)}>
          <div
            className="palette trophy-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Saved Championship Drafts"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="gp-head">
              <div>
                <b>🏆 Championship Trophy Case</b>
                <small>
                  {isCfb
                    ? 'Your saved National Championship–winning Starting 11 lineups'
                    : 'Your saved Super Bowl–winning Starting 11 lineups'}
                </small>
              </div>
              <button type="button" className="auth-close" onClick={() => setShowTrophies(false)} aria-label="Close">×</button>
            </div>
            <div className="trophy-list">
              {stats.savedDrafts.map((d) => (
                <div className="trophy-card" key={d.id}>
                  <div className="tc-head">
                    <div>
                      <b>
                        {d.undefeated
                          ? `🏆 ${d.record} Undefeated Champs`
                          : `🏆 ${d.record} ${isCfb ? 'National Champs' : 'Super Bowl Champs'}`}
                      </b>
                      <small>{d.savedAt} · Grade {d.grade} ({d.ovr} OVR) · MVP: {d.mvpName}</small>
                    </div>
                    <button
                      type="button"
                      className="linklike tc-del"
                      onClick={() => updateStats({ savedDrafts: stats.savedDrafts.filter((x) => x.id !== d.id) })}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="tc-roster">
                    {d.players.map((p, i) => (
                      <span key={`${p.role}-${i}`} className="tc-chip">
                        <em>{p.role}</em> {p.name} <small>({p.teamAbbr} · {p.grade})</small>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  )
}
