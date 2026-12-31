import { Fragment, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { PollRanking, StandingRow } from '../../api'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useCfbRankingsQuery } from '../../hooks/useTeamDirectory'
import { useFollowedTeams } from '../../lib/follow'
import { useLeague } from '../../lib/league'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import { CLINCH_LEGEND } from './clincher'
import StandingsTable from './StandingsTable'
import { useStandings } from './useStandings'

type View = 'division' | 'playoff'
type CfbView = 'cfp' | 'ap' | 'coaches' | 'conferences'
type SortMode = 'wins' | 'seed'

const NFL_VIEWS: { id: View; label: string }[] = [
  { id: 'division', label: 'Divisions' },
  { id: 'playoff', label: 'Playoff picture' },
]

const CFB_VIEWS: { id: CfbView; label: string }[] = [
  { id: 'cfp', label: 'CFP Top 25' },
  { id: 'ap', label: 'AP Poll' },
  { id: 'coaches', label: 'Coaches Poll' },
  { id: 'conferences', label: 'Conferences' },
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

function PollTable({ poll, highlight, isCfpPoll }: { poll: PollRanking; highlight: string[]; isCfpPoll: boolean }) {
  const hl = new Set(highlight)
  const hasPts = poll.ranks.some((r) => r.points > 0)
  const colSpan = hasPts ? 5 : 4
  return (
    <div className="card cfb-poll-card">
      <div className="cfb-poll-head">
        <div>
          <span className="pv-eyebrow">OFFICIAL COLLEGE FOOTBALL POLL</span>
          <h3>{poll.name}</h3>
        </div>
        {isCfpPoll && <span className="cfb-cut-note">Gold bar = Top 12 CFP Playoff Zone</span>}
      </div>
      <div className="scroll">
        <table className="standings cfb-poll-table">
          <thead>
            <tr>
              <th className="cfb-rk-col">RK</th>
              <th className="l">Team</th>
              <th>REC</th>
              {hasPts && <th>PTS</th>}
              <th>TREND</th>
            </tr>
          </thead>
          <tbody>
            {poll.ranks.map((r) => {
              const delta = r.previous != null ? r.previous - r.rank : null
              const inPlayoff = isCfpPoll && r.rank <= 12
              return (
                <Fragment key={`${r.rank}-${r.team.id}`}>
                  <tr className={`${hl.has(r.team.id) ? 'hl' : ''} ${inPlayoff ? 'cfb-in' : ''}`}>
                    <td className="num cfb-rk-col">
                      <span className={`seed-tag ${r.rank <= 4 ? 'seed-top' : r.rank <= 12 ? 'seed-div' : 'seed-out'}`}>
                        #{r.rank}
                      </span>
                    </td>
                    <td className="l cfb-team-cell">
                      <Link to={`/team/${r.team.id}`} className="cfb-team-link">
                        <span className="cfb-logo-box">
                          {r.team.logo && <img src={r.team.logo} alt="" width={24} height={24} />}
                        </span>
                        <b>{r.team.name}</b>
                        {r.firstPlaceVotes > 0 && <small className="cfb-fpv">({r.firstPlaceVotes})</small>}
                      </Link>
                    </td>
                    <td className="num"><b>{r.record}</b></td>
                    {hasPts && (
                      <td className="num">{r.points > 0 ? r.points.toLocaleString() : '—'}</td>
                    )}
                    <td className="num">
                      {delta != null && delta > 0 ? (
                        <span className="ldr-delta delta-up" title={`Moved up ${delta} spot${delta === 1 ? '' : 's'} (from #${r.previous})`}>▲{delta}</span>
                      ) : delta != null && delta < 0 ? (
                        <span className="ldr-delta delta-dn" title={`Dropped ${Math.abs(delta)} spot${Math.abs(delta) === 1 ? '' : 's'} (from #${r.previous})`}>▼{Math.abs(delta)}</span>
                      ) : r.previous == null ? (
                        <span className="ldr-delta delta-up" title="Newly ranked this week">NEW</span>
                      ) : null}
                    </td>
                  </tr>
                  {isCfpPoll && r.rank === 12 && (
                    <tr className="cutoff-row cfb-cutoff-row" aria-label="CFP Playoff cutoff">
                      <td colSpan={colSpan}><span>12-Team CFP Playoff Cutoff</span></td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function StandingsPage() {
  const { isCfb } = useLeague()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'playoff' ? 'playoff' : 'division'
  const setView = (v: View) => setParams(v === 'playoff' ? { view: v } : {})
  const [cfbView, setCfbView] = useState<CfbView>('cfp')
  const [sort, setSort] = useState<SortMode>('wins')
  const query = useStandings()
  const rankingsQ = useCfbRankingsQuery()
  const { ids: followed } = useFollowedTeams()
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const highlighted = prefs.favoriteTeamId ? [...new Set([...followed, prefs.favoriteTeamId])] : followed

  if (isCfb) {
    return (
      <>
        <div className="standings-bar">
          <Tabs tabs={CFB_VIEWS} value={cfbView} onChange={setCfbView} />
          <div className="standings-actions">
            <Link to="/bracket" className="prof-outline-btn standings-bk-link">12-Team CFP Bracket →</Link>
          </div>
        </div>

        {cfbView === 'conferences' ? (
          <QueryState query={query} what="CFB standings" variant="table">
            {(data) => (
              <div className="cols">
                {data.conferences.map((c) => (
                  <section key={c.name}>
                    <h2 className="section">{c.name}</h2>
                    {c.divisions.map((d) => (
                      <div className="card" key={d.name}>
                        <h3>{d.name}</h3>
                        <StandingsTable rows={d.rows} highlight={highlighted} />
                      </div>
                    ))}
                  </section>
                ))}
              </div>
            )}
          </QueryState>
        ) : (
          <QueryState query={rankingsQ} what="CFB rankings" variant="table">
            {(polls) => {
              const wanted =
                cfbView === 'cfp'
                  ? polls.find((p) => /playoff committee|cfp rankings/i.test(p.name)) ?? polls[0]
                  : cfbView === 'ap'
                    ? polls.find((p) => /ap/i.test(p.name)) ?? polls[0]
                    : polls.find((p) => /coaches|afca/i.test(p.name)) ?? polls[polls.length - 1]
              if (!wanted) return <p className="msg">Rankings unavailable right now.</p>
              return <PollTable poll={wanted} highlight={highlighted} isCfpPoll={cfbView === 'cfp'} />
            }}
          </QueryState>
        )}
      </>
    )
  }

  return (
    <>
      <div className="standings-bar">
        <Tabs tabs={NFL_VIEWS} value={view} onChange={setView} />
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
