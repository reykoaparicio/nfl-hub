import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import AccountMenu from '../features/auth/AccountMenu'
import { useAuth } from '../features/auth/authContext'
import AuthModal from '../features/auth/AuthModal'
import GameAlerts from '../features/scores/GameAlerts'
import LiveTicker from '../features/scores/LiveTicker'
import SearchPalette from '../features/search/SearchPalette'
import AchievementToasts from './AchievementToasts'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useTeamDirectory } from '../hooks/useTeamDirectory'
import { readableColor } from '../lib/color'
import { unlockAchievement } from '../lib/achievements'
import { useLeague, type LeagueId } from '../lib/league'
import { useUserPrefs } from '../lib/userPrefs'
import ErrorBoundary from './ErrorBoundary'
import LegalModal, { type LegalDocId } from './LegalModal'

const CURRENT_YEAR = new Date().getFullYear()

const ROUTE_TITLES_NFL: Record<string, string> = {
  '/': 'Live Scores',
  '/standings': 'Standings & Playoff Picture',
  '/leaders': 'MVP Race & League Leaders',
  '/bracket': 'Playoff Bracket Simulator',
  '/compare': 'Head-to-Head Compare',
  '/games': 'NFL 11 Games',
  '/settings': 'Profile & Settings',
}

const ROUTE_TITLES_CFB: Record<string, string> = {
  '/': 'Live CFB Scores',
  '/standings': 'CFP Top 25 & Conference Standings',
  '/leaders': 'Heisman Race & CFB Leaders',
  '/bracket': '12-Team CFP Bracket Simulator',
  '/compare': 'CFB Head-to-Head Compare',
  '/games': 'CFB 11 Games',
  '/settings': 'Profile & Settings',
}

function ShortcutsModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="auth-backdrop" onMouseDown={onClose}>
      <div className="auth-modal shortcuts-modal" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onMouseDown={(e) => e.stopPropagation()}>
        <div className="auth-head">
          <h2>Keyboard Shortcuts</h2>
          <button type="button" className="auth-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="sc-list">
          <div><span>Open search</span><span><kbd>⌘K</kbd> / <kbd>/</kbd></span></div>
          <div><span>Previous / next week (Scores)</span><span><kbd>←</kbd> <kbd>→</kbd></span></div>
          <div><span>Switch Game Center tabs</span><span><kbd>1</kbd>–<kbd>4</kbd></span></div>
          <div><span>Show keyboard shortcuts</span><span><kbd>?</kbd></span></div>
          <div><span>Close modal or menu</span><span><kbd>Esc</kbd></span></div>
        </div>
      </div>
    </div>
  )
}

export default function Layout() {
  const [searching, setSearching] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [showTop, setShowTop] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { league, isCfb, setLeague } = useLeague()
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const { dir } = useTeamDirectory()

  useDocumentTitle((isCfb ? ROUTE_TITLES_CFB : ROUTE_TITLES_NFL)[location.pathname])

  const handleSwitchLeague = (next: LeagueId) => {
    if (next === league) return
    setLeague(next)
    if (/^\/(game|team|player)\//.test(location.pathname)) {
      navigate('/')
    } else if (location.pathname === '/compare' && location.search) {
      navigate('/compare', { replace: true })
    }
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 480)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const favColor = !isCfb && prefs.matchTeamAccent && prefs.favoriteTeamId
    ? dir.get(prefs.favoriteTeamId)?.team.color
    : undefined

  useEffect(() => {
    const root = document.documentElement
    if (favColor) {
      root.style.setProperty('--accent', readableColor(favColor))
    } else {
      root.style.removeProperty('--accent')
    }
    return () => {
      root.style.removeProperty('--accent')
    }
  }, [favColor])

  const openSearch = () => {
    setShowHelp(false)
    setSearching(true)
    unlockAchievement(user?.uid, 'cmd_palette')
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const tag = el?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el?.isContentEditable)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setShowHelp(false)
        setSearching((s) => {
          if (!s) unlockAchievement(user?.uid, 'cmd_palette')
          return !s
        })
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const hasDialog = Boolean(document.querySelector('[role="dialog"]'))
      if (e.key === '/' && !hasDialog) {
        e.preventDefault()
        setShowHelp(false)
        setSearching(true)
        unlockAchievement(user?.uid, 'cmd_palette')
      } else if (e.key === '?') {
        if (hasDialog && !showHelp) return
        e.preventDefault()
        setSearching(false)
        setShowHelp((h) => !h)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showHelp, user?.uid])

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand-cluster">
          <Link to="/" className="brand" aria-label={isCfb ? 'CFBHub Home' : 'NFLHub Home'}>
            {isCfb ? 'CFB' : 'NFL'}<span>Hub</span>
          </Link>
          <div className="league-switch" role="group" aria-label="Select football league">
            <button
              type="button"
              className={league === 'nfl' ? 'on' : ''}
              aria-pressed={league === 'nfl'}
              onClick={() => handleSwitchLeague('nfl')}
            >
              NFL
            </button>
            <button
              type="button"
              className={league === 'cfb' ? 'on' : ''}
              aria-pressed={league === 'cfb'}
              onClick={() => handleSwitchLeague('cfb')}
            >
              CFB
            </button>
          </div>
        </div>
        <nav aria-label="Primary">
          <NavLink to="/" end>Scores</NavLink>
          <NavLink to="/standings">{isCfb ? 'Rankings' : 'Standings'}</NavLink>
          <NavLink to="/leaders">{isCfb ? 'Heisman' : 'Leaders'}</NavLink>
          <NavLink to="/bracket">{isCfb ? 'CFP Bracket' : 'Bracket'}</NavLink>
          <NavLink to="/compare">Compare</NavLink>
          <NavLink to="/games">Games</NavLink>
        </nav>
        <div className="topbar-actions">
          <button type="button" className="search-btn" onClick={openSearch} aria-label="Search">
            <span>Search teams, players, games</span><kbd>⌘K</kbd>
          </button>
          <button
            type="button"
            className="help-btn"
            onClick={() => setShowHelp(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          >
            ?
          </button>
          <AccountMenu />
        </div>
      </header>
      <LiveTicker />
      <main>
        <ErrorBoundary key={`${league}:${location.pathname}`}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="app-footer">
        <div className="af-left">
          <div className="af-copy">© Copyright {CURRENT_YEAR} {isCfb ? 'CFBHub' : 'NFLHub'}</div>
          <div className="af-sub">
            <button type="button" className="af-link" onClick={() => setShowHelp(true)}>
              Shortcuts <kbd>?</kbd>
            </button>
          </div>
        </div>
        <div className="af-right">
          <nav className="af-links" aria-label="Legal and policies">
            <button type="button" className="af-link" onClick={() => setLegalDoc('terms')}>Terms of use</button>
            <span className="af-dot" aria-hidden="true">•</span>
            <button type="button" className="af-link" onClick={() => setLegalDoc('cookies')}>Cookie policy</button>
            <span className="af-dot" aria-hidden="true">•</span>
            <button type="button" className="af-link" onClick={() => setLegalDoc('privacy')}>Privacy policy</button>
            <span className="af-dot" aria-hidden="true">•</span>
            <button type="button" className="af-link" onClick={() => setLegalDoc('data')}>Data statement</button>
          </nav>
          <p className="af-notice">
            The use of automatic services (robots, crawler, indexing etc.) as well as other methods for systematic or regular use is not permitted.
          </p>
        </div>
      </footer>
      {showTop && (
        <button
          type="button"
          className="scroll-top-btn"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑
        </button>
      )}
      {searching && <SearchPalette onClose={() => setSearching(false)} />}
      {showHelp && <ShortcutsModal onClose={() => setShowHelp(false)} />}
      {legalDoc && <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />}
      <AuthModal />
      <GameAlerts />
      <AchievementToasts />
    </div>
  )
}
