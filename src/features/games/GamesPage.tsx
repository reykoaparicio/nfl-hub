import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { useAchievements } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import AchievementsPanel from '../auth/AchievementsPanel'
import { useAuth } from '../auth/authContext'
import BuildPlayerGame from './BuildPlayerGame'
import CareerPathGame from './CareerPathGame'
import GuessPlayerGame from './GuessPlayerGame'
import HigherLowerGame from './HigherLowerGame'
import NflElevenGame from './NflElevenGame'
import NflGridGame from './NflGridGame'
import { todayKey, useGamesStats } from './gameData'

type GameId = 'eleven' | 'build' | 'grid' | 'guess' | 'higher' | 'career'

interface GameMeta {
  id: GameId
  title: string
  tag: string
  desc: string
  accent: string
}

const NFL_GAMES: GameMeta[] = [
  {
    id: 'eleven',
    title: 'NFL 11 Lineup',
    tag: 'SLOT DRAFT · 20-0 SIM',
    desc: 'Spin the 32-team slot reel, draft historic & active stars (A+ to C), then simulate a 17-0 & Super Bowl run.',
    accent: '#2ee59d',
  },
  {
    id: 'build',
    title: 'Build a Player',
    tag: '8-ATTR BUILDER · 1-SEASON SIM',
    desc: 'Roll 8 NFL stars & legends, steal one attribute from each, then simulate a 17-game NFL season & playoffs.',
    accent: '#b07cff',
  },
  {
    id: 'grid',
    title: 'NFL Grid 3×3',
    tag: 'TEAM × TEAM · 3 DIFFICULTIES',
    desc: 'Name an active NFL player or legend who played for both the row and column teams.',
    accent: '#5ab0ff',
  },
  {
    id: 'guess',
    title: 'Guess the Player',
    tag: 'WORDLE · 3 DIFFICULTIES',
    desc: 'Crack today’s mystery NFL star using team, division, position, age, and jersey clues.',
    accent: '#f5c542',
  },
  {
    id: 'higher',
    title: 'Higher or Lower',
    tag: 'LIVE STAT STREAK',
    desc: 'Pick which NFL leader has the higher live season stat and chase your all-time streak.',
    accent: '#ff7b54',
  },
  {
    id: 'career',
    title: 'NFL Career Path',
    tag: 'TEAM TIMELINE · 3 DIFFICULTIES',
    desc: 'Trace a player’s chronological NFL franchise timeline and name the star in 5 tries.',
    accent: '#38bdf8',
  },
]

const CFB_GAMES: GameMeta[] = [
  {
    id: 'eleven',
    title: 'CFB 11 Lineup',
    tag: 'SLOT DRAFT · 16-0 CFP SIM',
    desc: 'Spin 32 college football powerhouses, draft Heisman legends & active stars, then chase a 16-0 National Title.',
    accent: '#f5b335',
  },
  {
    id: 'build',
    title: 'Build a CFB Star',
    tag: '8-ATTR BUILDER · HEISMAN SIM',
    desc: 'Roll 8 college stars & Heisman legends, steal one attribute from each, then chase the Heisman & National Championship.',
    accent: '#b07cff',
  },
  {
    id: 'grid',
    title: 'CFB Transfer Grid 3×3',
    tag: 'SCHOOL × SCHOOL · 3 DIFFICULTIES',
    desc: 'Name a transfer portal star or college legend who suited up for both the row and column schools.',
    accent: '#5ab0ff',
  },
  {
    id: 'guess',
    title: 'Guess the CFB Player',
    tag: 'WORDLE · 3 DIFFICULTIES',
    desc: 'Crack today’s mystery college football star using school, conference, position, and jersey clues.',
    accent: '#f5c542',
  },
  {
    id: 'higher',
    title: 'Higher or Lower',
    tag: 'LIVE FBS STAT STREAK',
    desc: 'Pick which college football leader has the higher live season stat and chase your all-time streak.',
    accent: '#ff7b54',
  },
  {
    id: 'career',
    title: 'CFB Transfer Path',
    tag: 'PORTAL TIMELINE · 3 DIFFICULTIES',
    desc: 'Trace a star’s chronological college transfer portal path and name the player before running out of tries.',
    accent: '#38bdf8',
  },
]

function GamePreview({ id, logos }: { id: GameId; logos: string[] }) {
  if (id === 'eleven') {
    return (
      <div className="gpv gpv-eleven" aria-hidden="true">
        {/* Mini Slot Machine on left */}
        <div className="gpv-slot">
          <div className="gpv-slot-lights"><i /><i /><i /><i /><i /></div>
          <div className="gpv-slot-win">
            {logos[0] ? <img src={logos[0]} alt="" width={24} height={24} /> : <span>SF</span>}
          </div>
          <span className="gpv-slot-lever" />
        </div>
        {/* Mini Stadium Field with A+ / A nodes */}
        <div className="gpv-field">
          <div className="gpv-f-row">
            <span className="gpv-node gold"><em>WR</em><b>A+</b></span>
            <span className="gpv-node em"><em>QB</em><b>A</b></span>
            <span className="gpv-node em"><em>TE</em><b>B+</b></span>
          </div>
          <div className="gpv-los" />
          <div className="gpv-f-row">
            <span className="gpv-node gold"><em>DL</em><b>A+</b></span>
            <span className="gpv-node em"><em>LB</em><b>A-</b></span>
            <span className="gpv-node open"><em>CB</em><b>+</b></span>
          </div>
        </div>
      </div>
    )
  }

  if (id === 'build') {
    return (
      <div className="gpv gpv-build" aria-hidden="true">
        <svg className="gpv-b-hex" viewBox="0 0 92 92" fill="none">
          <polygon points="46,8 73,19 84,46 73,73 46,84 19,73 8,46 19,19" stroke="#ffffff24" strokeWidth="1.2" />
          <polygon points="46,21 64,28 71,46 64,64 46,71 28,64 21,46 28,28" stroke="#ffffff18" strokeWidth="1" />
          <polygon
            points="46,11 70,22 79,46 69,69 46,79 22,68 14,46 23,23"
            fill="#b07cff"
            fillOpacity="0.3"
            stroke="#b07cff"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="46" cy="11" r="2.8" fill="#f5c542" />
          <circle cx="70" cy="22" r="2.8" fill="#b07cff" />
          <circle cx="79" cy="46" r="2.8" fill="#b07cff" />
          <circle cx="69" cy="69" r="2.8" fill="#b07cff" />
          <circle cx="46" cy="79" r="2.8" fill="#b07cff" />
          <circle cx="22" cy="68" r="2.8" fill="#b07cff" />
          <circle cx="14" cy="46" r="2.8" fill="#2ee59d" />
          <circle cx="23" cy="23" r="2.8" fill="#2ee59d" />
        </svg>
        <div className="gpv-b-info">
          <span className="gpv-b-ovr"><b>99</b><em>OVR</em></span>
          <div className="gpv-b-chips">
            <span className="gold">ARM 99</span>
            <span>SPD 98</span>
            <span>IQ 97</span>
          </div>
        </div>
      </div>
    )
  }

  if (id === 'grid') {
    const colLogos = [logos[0], logos[1], logos[2]]
    const rowLogos = [logos[3], logos[4], logos[5]]
    const cells = ['ok', 'ok', 'open', 'open', 'ok', 'ok', 'ok', 'open', 'ok']
    return (
      <div className="gpv gpv-grid" aria-hidden="true">
        <div className="gpv-g-mat">
          <span className="gpv-g-corner">3×3</span>
          {colLogos.map((src, i) => (
            <span className="gpv-g-h" key={`c-${i}`}>
              {src ? <img src={src} alt="" width={18} height={18} /> : <i>T</i>}
            </span>
          ))}
          {[0, 1, 2].map((r) => (
            <div className="gpv-g-row" key={r}>
              <span className="gpv-g-h">
                {rowLogos[r] ? <img src={rowLogos[r]} alt="" width={18} height={18} /> : <i>T</i>}
              </span>
              {[0, 1, 2].map((c) => {
                const st = cells[r * 3 + c]
                return (
                  <span key={`${r}-${c}`} className={`gpv-g-cell ${st}`}>
                    {st === 'ok' ? '✓' : '+'}
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (id === 'guess') {
    return (
      <div className="gpv gpv-guess" aria-hidden="true">
        <div className="gpv-sil">
          <svg className="gpv-sil-svg" viewBox="0 0 64 64" fill="none">
            <defs>
              <radialGradient id="silGlow" cx="50%" cy="38%" r="55%">
                <stop offset="0%" stopColor="#f5c542" stopOpacity="0.45" />
                <stop offset="65%" stopColor="#f5c542" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0e1013" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="silBody" x1="32" y1="10" x2="32" y2="62" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1b1f27" />
                <stop offset="100%" stopColor="#090b0f" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="31" fill="url(#silGlow)" />
            {/* Contoured NFL helmet + broad shoulder pads silhouette */}
            <path
              d="M32 10c-7.4 0-12.6 5.1-12.6 12.2 0 4.2 1.8 7.8 4.9 9.9l.5 2.4c-6.8 1.5-13.1 4.6-16.4 10.6L6 58h52l-2.4-12.9c-3.3-6-9.6-9.1-16.4-10.6l.5-2.4c3.1-2.1 4.9-5.7 4.9-9.9C44.6 15.1 39.4 10 32 10Z"
              fill="url(#silBody)"
              stroke="#f5c542"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Subtle helmet brow & facemask glint */}
            <path
              d="M22.5 22.8c2.6-1.4 6-2 9.5-2s6.9.6 9.5 2"
              stroke="#f5c542"
              strokeOpacity="0.35"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="gpv-sil-q">?</span>
        </div>
        <div className="gpv-clues">
          <div className="gpv-crow">
            <span className="miss">NFC</span>
            <span className="close">WR</span>
            <span className="miss">28 ↓</span>
            <span className="hit">#18</span>
          </div>
          <div className="gpv-crow">
            <span className="hit">AFC</span>
            <span className="hit">QB</span>
            <span className="close">26 ↑</span>
            <span className="hit">#17</span>
          </div>
          <div className="gpv-crow">
            <span className="hit">BUF</span>
            <span className="hit">QB</span>
            <span className="hit">29</span>
            <span className="hit">#17</span>
          </div>
        </div>
      </div>
    )
  }

  if (id === 'career') {
    return (
      <div className="gpv gpv-career" aria-hidden="true">
        <div className="gpv-cp-node">
          {logos[0] ? <img src={logos[0]} alt="" width={24} height={24} /> : <b>SF</b>}
        </div>
        <span className="gpv-cp-arr">→</span>
        <div className="gpv-cp-node">
          {logos[2] ? <img src={logos[2]} alt="" width={24} height={24} /> : <b>KC</b>}
        </div>
        <span className="gpv-cp-arr">→</span>
        <div className="gpv-cp-node mystery">
          <b>?</b>
        </div>
      </div>
    )
  }

  return (
    <div className="gpv gpv-higher" aria-hidden="true">
      <div className="gpv-hl-side left">
        {logos[1] && <img src={logos[1]} alt="" width={22} height={22} />}
        <b className="num">4,812</b>
        <small>PASS YDS</small>
      </div>
      <span className="gpv-hl-vs">VS</span>
      <div className="gpv-hl-side right">
        <span className="gpv-hl-pill up">▲ HIGHER</span>
        <span className="gpv-hl-pill dn">▼ LOWER</span>
      </div>
    </div>
  )
}

export default function GamesPage() {
  const [params, setParams] = useSearchParams()
  const [showAchievements, setShowAchievements] = useState(false)
  const { league, isCfb } = useLeague()
  const { user } = useAuth()
  const { unlockedCount, pendingCount, totalCount } = useAchievements(user?.uid)
  const { stats } = useGamesStats()
  const { dir } = useTeamDirectory()
  const today = todayKey()

  const games = isCfb ? CFB_GAMES : NFL_GAMES
  // Pull recognizable logos for crisp live preview art
  const sampleIds = isCfb ? ['61', '194', '333', '251', '2483', '130'] : ['25', '2', '12', '21', '33', '8']
  const sampleLogos = sampleIds
    .map((id) => dir.get(id)?.team.logo)
    .filter((x): x is string => Boolean(x))

  const raw = params.get('play')
  const active: GameId =
    raw === 'build' || raw === 'grid' || raw === 'guess' || raw === 'higher' || raw === 'career' || raw === 'eleven'
      ? raw
      : 'eleven'

  const meta = games.find((g) => g.id === active) ?? games[0]
  useDocumentTitle(`${meta.title} · ${isCfb ? 'CFB' : 'NFL'} 11 Games`)

  const selectGame = (id: GameId) => {
    setParams({ play: id }, { replace: true })
  }

  const badgesFor = (id: GameId): { playedToday: boolean; metric: string } => {
    if (id === 'eleven') {
      const playedToday = stats.elevenDailyDone === today
      const metric = stats.elevenRings > 0
        ? `🏆 ${stats.elevenRings} ${isCfb ? 'Titles' : 'SB'} · ${stats.elevenBestWins}W`
        : stats.elevenBestWins > 0
          ? `Best ${stats.elevenBestWins}W`
          : stats.elevenBest > 0
            ? `Best ${stats.elevenBest}/11`
            : 'Daily ready'
      return { playedToday, metric }
    }
    if (id === 'build') {
      const playedToday = stats.buildDailyDone === today
      const metric = stats.buildRings > 0
        ? `🏆 ${stats.buildRings} ${isCfb ? 'Titles' : 'SB'} · ${stats.buildBestOvr} OVR`
        : stats.buildBestSeason > 0
          ? `Best ${stats.buildBestSeason} pts`
          : stats.buildBestOvr > 0
            ? `Best ${stats.buildBestOvr} OVR`
            : 'Daily ready'
      return { playedToday, metric }
    }
    if (id === 'grid') {
      const playedToday = stats.gridDailyDone === today
      const metric = stats.gridBest > 0 ? `Best ${stats.gridBest}/9` : 'Daily ready'
      return { playedToday, metric }
    }
    if (id === 'guess') {
      const playedToday = stats.guessDailyDone === today
      const metric = stats.guessStreak > 0 ? `🔥 ${stats.guessStreak} streak` : '0 streak'
      return { playedToday, metric }
    }
    if (id === 'career') {
      const playedToday = stats.careerDailyDone === today
      const metric = stats.careerStreak > 0 ? `🔥 ${stats.careerStreak} streak` : 'Daily ready'
      return { playedToday, metric }
    }
    const playedToday = stats.hlDailyDone === today
    const metric = stats.hlBest > 0 ? `🔥 ${stats.hlBest} best` : '0 streak'
    return { playedToday, metric }
  }

  return (
    <div className="games-page">
      <div className="games-head games-head-row">
        <div>
          <span className="games-eyebrow">
            {isCfb ? 'CFB 11 · COLLEGE FOOTBALL ARCADE' : 'NFL 11 · DAILY & UNLIMITED ARCADE'}
          </span>
          <h1>{isCfb ? 'College Football Games' : 'NFL Games'}</h1>
          <p className="bk-sub">
            {isCfb
              ? 'College football trivia, Heisman builders, transfer portal grids, and stat showdowns — verified live against FBS rosters & stats.'
              : 'Daily football trivia, lineup builders, and stat showdowns — verified 100% live against current NFL rosters & stats.'}
          </p>
        </div>
        <button
          type="button"
          className={`ach-open-btn ${pendingCount > 0 ? 'has-pending' : ''}`}
          onClick={() => setShowAchievements(true)}
        >
          <span aria-hidden="true">🏆</span>
          <span>Achievements</span>
          <b className="num">
            {user ? `${unlockedCount}/${totalCount}` : pendingCount > 0 ? `${pendingCount} unsaved` : `0/${totalCount}`}
          </b>
        </button>
      </div>

      <div className="games-deck" role="tablist" aria-label={isCfb ? 'College Football mini-games' : 'NFL mini-games'}>
        {games.map((g) => {
          const isOn = g.id === active
          const { playedToday, metric } = badgesFor(g.id)
          const isStreak = metric.startsWith('🔥') || metric.startsWith('🏆')
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={isOn}
              className={`game-tile ${isOn ? 'on' : ''}`}
              style={{ '--gt-accent': g.accent } as React.CSSProperties}
              onClick={() => selectGame(g.id)}
            >
              <div className="gt-media">
                <GamePreview id={g.id} logos={sampleLogos} />
                <div className="gt-badges">
                  {playedToday && (
                    <span className="gt-stat done">✓ Played today</span>
                  )}
                  <span className={`gt-stat ${isStreak ? 'streak' : ''}`}>
                    {metric}
                  </span>
                </div>
              </div>
              <div className="gt-body">
                <span className="gt-tag">{g.tag}</span>
                <b>{g.title}</b>
                <p>{g.desc}</p>
              </div>
            </button>
          )
        })}
      </div>

      <section className="game-stage" aria-label={meta.title}>
        {active === 'eleven' && <NflElevenGame key={`eleven-${league}`} />}
        {active === 'build' && <BuildPlayerGame key={`build-${league}`} />}
        {active === 'grid' && <NflGridGame key={`grid-${league}`} />}
        {active === 'guess' && <GuessPlayerGame key={`guess-${league}`} />}
        {active === 'higher' && <HigherLowerGame key={`higher-${league}`} />}
        {active === 'career' && <CareerPathGame key={`career-${league}`} />}
      </section>

      {showAchievements && (
        <div className="palette-backdrop" onMouseDown={() => setShowAchievements(false)}>
          <div
            className="palette ach-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${isCfb ? 'CFBHub' : 'NFLHub'} Achievements`}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="gp-head">
              <div>
                <b>🏆 {isCfb ? 'CFBHub' : 'NFLHub'} Achievements</b>
                <small>
                  {user
                    ? `Signed in · ${unlockedCount} of ${totalCount} saved to your profile`
                    : 'Sign in required to save achievements'}
                </small>
              </div>
              <button
                type="button"
                className="auth-close"
                onClick={() => setShowAchievements(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="ach-modal-body">
              <AchievementsPanel compact />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
