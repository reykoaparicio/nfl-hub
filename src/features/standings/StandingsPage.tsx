import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { StandingRow } from '../../api'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useFollowedTeams } from '../../lib/follow'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import { CLINCH_LEGEND } from './clincher'
import StandingsTable from './StandingsTable'
import { useStandings } from './useStandings'

type View = 'division' | 'playoff'
type SortMode = 'wins' | 'seed'
const VIEWS: { id: View; label: string }[] = [
  { id: 'division', label: 'Divisions' },
  { id: 'playoff', label: 'Playoff picture' },
]

const parseNum = (v: string) => Number(String(v).replace(/^\+/, '')) || 0
const sortByWins = (rows: StandingRow[]) =>
  [...rows].sort(
    (a, b) =>
      b.wins - a.wins ||
      a.losses - b.losses ||
      b.ties - a.ties ||
      parseNum(b.diff) - parseNum(a.diff) ||
      (a.seed ?? 99) - (b.seed ?? 99),
  )

export default function StandingsPage() {
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'playoff' ? 'playoff' : 'division'
  const setView = (v: View) => setParams(v === 'playoff' ? { view: v } : {})
  const [sort, setSort] = useState<SortMode>('wins')
  const query = useStandings()
  const { ids: followed } = useFollowedTeams()
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const highlighted = prefs.favoriteTeamId ? [...new Set([...followed, prefs.favoriteTeamId])] : followed

  return (
    <>
      <div className="standings-bar">
        <Tabs tabs={VIEWS} value={view} onChange={setView} />
        <div className="standings-actions">
          {view === 'playoff' && (
            <div className="seg" role="group" aria-label="Sort conference standings">
              <button type="button" className={sort === 'wins' ? 'on' : ''} onClick={() => setSort('wins')}>By wins</button>
              <button type="button" className={sort === 'seed' ? 'on' : ''} onClick={() => setSort('seed')}>By seed</button>
            </div>
          )}
          <Link to="/bracket" className="prof-outline-btn standings-bk-link">Playoff Bracket →</Link>
        </div>
      </div>
      <QueryState query={query} what="standings" variant="table">
        {(data) => {
          const allRows = data.conferences.flatMap((c) => c.seeds)
          const present = new Set(allRows.map((r) => r.clincher.trim().toLowerCase()))
          if (allRows.some((r) => r.seed != null && r.seed > 7 && r.clincher.toLowerCase() !== 'e')) {
            present.add('hunt')
          }
          const legend = CLINCH_LEGEND.filter((item) => present.has(item.code))
          return (
            <>
              {legend.length > 0 && (
                <div className="clinch-legend" aria-label="Playoff status key">
                  {legend.map((item) => (
                    <span className="clinch-legend-item" key={item.code} title={item.detail}>
                      <span className={`clinch-badge clinch-${item.tone}`}>{item.short}</span>
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="cols">
                {data.conferences.map((c) => (
                  <section key={c.name}>
                    <h2 className="section">{c.name}</h2>
                    {view === 'division'
                      ? c.divisions.map((d) => (
                          <div className="card" key={d.name}><h3>{d.name}</h3><StandingsTable rows={d.rows} highlight={highlighted} /></div>
                        ))
                      : <div className="card">
                          <StandingsTable
                            rows={sort === 'wins' ? sortByWins(c.seeds) : c.seeds}
                            showSeed
                            showCutoff={sort === 'seed'}
                            highlight={highlighted}
                          />
                          <p className="note">
                            {sort === 'wins'
                              ? 'Ordered by wins. Green bar marks the 7 playoff teams; # shows official playoff seed.'
                              : 'Top 7 (green bar) make the playoffs, ranked by official NFL seeding.'}
                          </p>
                        </div>}
                  </section>
                ))}
              </div>
            </>
          )
        }}
      </QueryState>
    </>
  )
}
