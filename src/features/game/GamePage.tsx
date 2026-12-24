import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import BoxScoreTab from './BoxScoreTab'
import GameHeader from './GameHeader'
import LineupsTab from './LineupsTab'
import PlayByPlayTab from './PlayByPlayTab'
import PreviewTab from './PreviewTab'
import StandingsImpactTab from './StandingsImpactTab'
import SummaryTab from './SummaryTab'
import { useGame } from './useGame'

type Tab = 'preview' | 'lineups' | 'summary' | 'box' | 'pbp' | 'impact'

const PRE_TABS: { id: Tab; label: string }[] = [
  { id: 'preview', label: 'Preview' },
  { id: 'lineups', label: 'Projected Lineups' },
  { id: 'impact', label: 'Standings Impact' },
]

const LIVE_TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'box', label: 'Box Score' },
  { id: 'pbp', label: 'Play-by-Play' },
  { id: 'lineups', label: 'Lineups' },
  { id: 'impact', label: 'Standings Impact' },
]

export default function GamePage() {
  const { id = '' } = useParams()
  const [selectedTab, setSelectedTab] = useState<Tab | null>(null)
  const query = useGame(id)
  const g = query.data?.game
  const isPre = g?.state === 'pre'
  const tabs = isPre ? PRE_TABS : LIVE_TABS
  const defaultTab: Tab = isPre ? 'preview' : 'summary'
  const activeTab: Tab =
    selectedTab && tabs.some((t) => t.id === selectedTab) ? selectedTab : defaultTab

  useDocumentTitle(
    g
      ? g.state === 'pre'
        ? `${g.away.team.abbr} @ ${g.home.team.abbr} · Preview`
        : `${g.away.team.abbr} ${g.away.score ?? 0}–${g.home.score ?? 0} ${g.home.team.abbr}`
      : 'Game Center',
  )

  // Press 1-5 to switch Game Center tabs when not typing in an input or dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      const tag = el?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return
      if (document.querySelector('[role="dialog"]')) return
      if (!/^[1-5]$/.test(e.key)) return
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < tabs.length) setSelectedTab(tabs[idx].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tabs])

  return (
    <div className="page-narrow">
      <Link to="/" className="back">‹ Scores</Link>
      <QueryState query={query} what="game">
        {(d) => (
          <>
            <GameHeader game={d.game} />
            <Tabs tabs={tabs} value={activeTab} onChange={setSelectedTab} />
            {activeTab === 'preview' && (
              <PreviewTab d={d} onOpenLineups={() => setSelectedTab('lineups')} />
            )}
            {activeTab === 'lineups' && <LineupsTab d={d} />}
            {activeTab === 'summary' && <SummaryTab d={d} />}
            {activeTab === 'box' && <BoxScoreTab d={d} />}
            {activeTab === 'pbp' && <PlayByPlayTab d={d} />}
            {activeTab === 'impact' && <StandingsImpactTab d={d} />}
          </>
        )}
      </QueryState>
    </div>
  )
}
