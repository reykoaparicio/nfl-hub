import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import Layout from '../components/Layout'
import { PageSkeleton, type SkeletonVariant } from '../components/QueryState'
import ScoresPage from '../features/scores/ScoresPage'

const RELOAD_KEY = 'nflhub:chunk-reload'

/**
 * Wraps React.lazy so if a background deploy replaced hashed JS chunks while the user's tab was open,
 * the browser automatically reloads once to pick up the fresh index.html instead of sticking on a broken route.
 */
function lazyRetry<T extends ComponentType<unknown>>(loader: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const mod = await loader()
      sessionStorage.removeItem(RELOAD_KEY)
      return mod
    } catch (err) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1')
        window.location.reload()
        return new Promise<{ default: T }>(() => {})
      }
      sessionStorage.removeItem(RELOAD_KEY)
      throw err
    }
  })
}

// Vite fires this event when a preloaded CSS/JS chunk 404s after a new deployment.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    if (!sessionStorage.getItem(RELOAD_KEY)) {
      sessionStorage.setItem(RELOAD_KEY, '1')
      window.location.reload()
    }
  })
}

const GamePage = lazyRetry(() => import('../features/game/GamePage'))
const TeamPage = lazyRetry(() => import('../features/team/TeamPage'))
const PlayerPage = lazyRetry(() => import('../features/player/PlayerPage'))
const StandingsPage = lazyRetry(() => import('../features/standings/StandingsPage'))
const LeadersPage = lazyRetry(() => import('../features/leaders/LeadersPage'))
const BracketPage = lazyRetry(() => import('../features/bracket/BracketPage'))
const ComparePage = lazyRetry(() => import('../features/compare/ComparePage'))
const GamesPage = lazyRetry(() => import('../features/games/GamesPage'))
const ProfilePage = lazyRetry(() => import('../features/auth/ProfilePage'))

function Lazy({ variant = 'detail', children }: { variant?: SkeletonVariant; children: React.ReactNode }) {
  return <Suspense fallback={<PageSkeleton variant={variant} />}>{children}</Suspense>
}

/** Re-mount on query-string change so `/?team=…` links from search reset the filters. */
function ScoresRoute() {
  return <ScoresPage key={useLocation().search} />
}

/** Re-mount on entity ID change so switching teams/players/games resets active tabs cleanly. */
function GameRoute() {
  return <Lazy variant="detail"><GamePage key={useParams().id} /></Lazy>
}
function TeamRoute() {
  return <Lazy variant="detail"><TeamPage key={useParams().id} /></Lazy>
}
function PlayerRoute() {
  return <Lazy variant="detail"><PlayerPage key={useParams().id} /></Lazy>
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ScoresRoute />} />
        <Route path="game/:id" element={<GameRoute />} />
        <Route path="team/:id" element={<TeamRoute />} />
        <Route path="player/:id" element={<PlayerRoute />} />
        <Route path="standings" element={<Lazy variant="table"><StandingsPage /></Lazy>} />
        <Route path="leaders" element={<Lazy variant="cards"><LeadersPage /></Lazy>} />
        <Route path="bracket" element={<Lazy variant="cards"><BracketPage /></Lazy>} />
        <Route path="compare" element={<Lazy variant="cards"><ComparePage /></Lazy>} />
        <Route path="games" element={<Lazy variant="cards"><GamesPage /></Lazy>} />
        <Route path="settings" element={<Lazy variant="detail"><ProfilePage /></Lazy>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
