import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { readableColor } from '../../lib/color'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import CareerTab from './CareerTab'
import CityBackdrop from './CityBackdrop'
import GameLogTable from './GameLogTable'
import OverviewTab from './OverviewTab'
import PlayerHeader from './PlayerHeader'
import TrendChart from './TrendChart'
import { useGameLog, usePlayer, usePlayerStats } from './usePlayer'

type Tab = 'overview' | 'gamelog' | 'career'
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'gamelog', label: 'Game log' },
  { id: 'career', label: 'Career' },
]

export default function PlayerPage() {
  const { id = '' } = useParams()
  const [tab, setTab] = useState<Tab>('overview')
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const player = usePlayer(id)
  const log = useGameLog(id)
  const stats = usePlayerStats(id)

  const team = player.data?.team
  const color = readableColor(team?.color ?? '#555')
  const altColor = team?.altColor ? readableColor(team.altColor) : undefined
  useDocumentTitle(player.data?.name ?? 'Player')

  return (
    <>
      {team && prefs.showCityStickers && (
        <CityBackdrop
          teamAbbr={team.abbr}
          teamName={team.name}
          color={color}
          altColor={altColor}
        />
      )}
      <div className="page-narrow player-page-content">
        <Link to="/" className="back">‹ Scores</Link>
        <QueryState query={player} what="player">
          {(p) => (
            <>
              <PlayerHeader p={p} />
              <Tabs tabs={TABS} value={tab} onChange={setTab} />
              {tab === 'overview' && <OverviewTab p={p} log={log.data} />}
              {tab === 'gamelog' && (
                <QueryState query={log} what="game log" variant="table">
                  {(l) => (
                    <div style={{ display: 'grid', gap: 12 }}>
                      <TrendChart log={l} color={color} />
                      <GameLogTable log={l} totals />
                    </div>
                  )}
                </QueryState>
              )}
              {tab === 'career' && (
                <QueryState query={stats} what="career stats" variant="table">
                  {(c) => <CareerTab categories={c} position={p.position} />}
                </QueryState>
              )}
            </>
          )}
        </QueryState>
      </div>
    </>
  )
}
