import { useState } from 'react'
import type { Game } from '../../api'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useStandingsQuery } from '../../hooks/useTeamDirectory'
import { ClinchBoard, InjuryList, Dot, LatestFeed, MovesList, NewsList } from './Panels'
import { useInjuries, useNews, useTransactions } from './usePulse'

type Tab = 'latest' | 'news' | 'injuries' | 'moves' | 'clinch'
const TABS: { id: Tab; label: string }[] = [
  { id: 'latest', label: 'Latest' },
  { id: 'news', label: 'News' },
  { id: 'injuries', label: 'Injuries' },
  { id: 'moves', label: 'Moves' },
  { id: 'clinch', label: 'Clinch' },
]

export default function PulsePanel({ visibleGames }: { visibleGames: Game[] }) {
  const [tab, setTab] = useState<Tab>('latest')
  const news = useNews()
  const injuries = useInjuries()
  const moves = useTransactions()
  const standings = useStandingsQuery()

  return (
    <aside className="rail right" aria-label="League pulse">
      <h3 className="rail-h">League pulse</h3>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'latest' && (
        <>
          <p className="legend">
            <span><Dot cat="news" /> News</span><span><Dot cat="injury" /> Injury</span><span><Dot cat="move" /> Move</span>
          </p>
          {news.data && injuries.data && moves.data
            ? <LatestFeed news={news.data} injuries={injuries.data} moves={moves.data} games={visibleGames} />
            : <p className="msg">Loading…</p>}
        </>
      )}
      {tab === 'news' && <QueryState query={news} what="news">{(d) => <NewsList items={d} />}</QueryState>}
      {tab === 'injuries' && (
        <QueryState query={injuries} what="injuries">
          {(d) => <InjuryList items={d} games={visibleGames} />}
        </QueryState>
      )}
      {tab === 'moves' && <QueryState query={moves} what="transactions">{(d) => <MovesList items={d} />}</QueryState>}
      {tab === 'clinch' && <QueryState query={standings} what="standings">{(d) => <ClinchBoard standings={d} />}</QueryState>}
    </aside>
  )
}
