import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import Layout from '../components/Layout'
import { PageSkeleton, type SkeletonVariant } from '../components/QueryState'
import ScoresPage from '../features/scores/ScoresPage'

const GamePage = lazy(() => import('../features/game/GamePage'))
const TeamPage = lazy(() => import('../features/team/TeamPage'))
const PlayerPage = lazy(() => import('../features/player/PlayerPage'))
const StandingsPage = lazy(() => import('../features/standings/StandingsPage'))
const LeadersPage = lazy(() => import('../features/leaders/LeadersPage'))
const BracketPage = lazy(() => import('../features/bracket/BracketPage'))
const ComparePage = lazy(() => import('../features/compare/ComparePage'))
const GamesPage = lazy(() => import('../features/games/GamesPage'))
const ProfilePage = lazy(() => import('../features/auth/ProfilePage'))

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
