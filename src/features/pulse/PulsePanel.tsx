import { useState } from 'react'
import type { Game } from '../../api'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useCfbRankingsQuery, useStandingsQuery } from '../../hooks/useTeamDirectory'
import { useLeague } from '../../lib/league'
import { CfbTop25Mini, ClinchBoard, Dot, InjuryList, LatestFeed, MovesList, NewsList } from './Panels'
import { useInjuries, useNews, useTransactions } from './usePulse'

type Tab = 'latest' | 'news' | 'injuries' | 'moves' | 'clinch'

const NFL_TABS: { id: Tab; label: string }[] = [
  { id: 'latest', label: 'Latest' },
  { id: 'news', label: 'News' },
  { id: 'injuries', label: 'Injuries' },
  { id: 'moves', label: 'Moves' },
  { id: 'clinch', label: 'Clinch' },
]

const CFB_TABS: { id: Tab; label: string }[] = [
  { id: 'latest', label: 'Latest' },
  { id: 'news', label: 'News' },
  { id: 'moves', label: 'Portal' },
  { id: 'injuries', label: 'Injuries' },
  { id: 'clinch', label: 'Top 25' },
]

export default function PulsePanel({ visibleGames }: { visibleGames: Game[] }) {
  const { isCfb } = useLeague()
  const [tab, setTab] = useState<Tab>('latest')
  const news = useNews()
  const injuries = useInjuries()
  const moves = useTransactions()
  const standings = useStandingsQuery()
  const cfbRankings = useCfbRankingsQuery()

  return (
    <aside className="rail right" aria-label={isCfb ? 'CFB pulse' : 'League pulse'}>
      <h3 className="rail-h">{isCfb ? 'CFB pulse' : 'League pulse'}</h3>
      <Tabs tabs={isCfb ? CFB_TABS : NFL_TABS} value={tab} onChange={setTab} />
      {tab === 'latest' && (
        <>
          <p className="legend">
            <span><Dot cat="news" /> News</span>
            <span><Dot cat="injury" /> Injury</span>
            <span><Dot cat="move" /> {isCfb ? 'Portal / Move' : 'Move'}</span>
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
      {tab === 'moves' && (
        <QueryState query={moves} what={isCfb ? 'portal moves' : 'transactions'}>
          {(d) => <MovesList items={d} />}
        </QueryState>
      )}
      {tab === 'clinch' && (
        isCfb
          ? <QueryState query={cfbRankings} what="CFP Top 25">{(d) => <CfbTop25Mini polls={d} />}</QueryState>
          : <QueryState query={standings} what="standings">{(d) => <ClinchBoard standings={d} />}</QueryState>
      )}
    </aside>
  )
}
