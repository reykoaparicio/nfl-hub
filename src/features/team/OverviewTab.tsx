import { Link } from 'react-router-dom'
import type { Schedule, TeamProfile } from '../../api'
import QueryState from '../../components/QueryState'
import { useStandingsQuery } from '../../hooks/useTeamDirectory'
import Avatar from '../game/Avatar'
import GameCard from '../scores/GameCard'
import { NewsList } from '../pulse/Panels'
import StandingsTable from '../standings/StandingsTable'
import { ResultChip, ScheduleRow } from './ScheduleList'
import { toResult } from './scheduleUtils'
import { useTeamInjuries, useTeamNews } from './useTeam'

const SEVERITY: Record<string, number> = { Out: 0, 'Injured Reserve': 0, Doubtful: 1, Questionable: 2 }
const SEV_COLOR: Record<number, string> = { 0: '#ff6b6d', 1: '#ffcf7a', 2: '#e6e27a', 3: '#8b919b' }

function Form({ schedule, teamId }: { schedule: Schedule; teamId: string }) {
  const played = schedule.items.map((i) => toResult(i, teamId)).filter((r) => r.outcome)
  const last = played.slice(-5)
  if (!last.length) return null
  return (
    <>
      <h2 className="section">Recent form</h2>
      <div className="card form">
        {last.map((r) => <ResultChip key={r.item.game.id} outcome={r.outcome} />)}
        <small>Last {last.length} games</small>
      </div>
      <div className="card list">{[...last].reverse().map((r) => <ScheduleRow key={r.item.game.id} r={r} />)}</div>
    </>
  )
}

export default function OverviewTab({ profile, schedule }: { profile: TeamProfile; schedule: Schedule }) {
  const id = profile.team.id
  const standings = useStandingsQuery()
  const news = useTeamNews(id)
  const injuries = useTeamInjuries(id)
  const upcoming = schedule.items.find((i) => i.game.state !== 'post')
  const division = standings.data?.conferences.flatMap((c) => c.divisions).find((d) => d.rows.some((r) => r.team.id === id))

  return (
    <div className="team-cols">
      <div>
        {upcoming && (
          <>
            <h2 className="section">{upcoming.game.state === 'in' ? 'Live now' : 'Next game'}</h2>
            <div className="grid solo"><GameCard game={upcoming.game} /></div>
          </>
        )}
        <Form schedule={schedule} teamId={id} />
        {division && (
          <>
            <h2 className="section">{division.name}</h2>
            <div className="card"><StandingsTable rows={division.rows} highlight={[id]} /></div>
            <p className="note"><Link to="/standings">Full standings ›</Link></p>
          </>
        )}
      </div>
      <div>
        <h2 className="section">Injury report</h2>
        <div className="card">
          <QueryState query={injuries} what="injuries">
            {(rows) => rows.length === 0 ? <p className="hint">No reported injuries.</p> : (
              <ul className="pulse-list">
                {[...rows].sort((a, b) => (SEVERITY[a.status] ?? 3) - (SEVERITY[b.status] ?? 3)).slice(0, 12).map((i, k) => {
                  const sev = SEVERITY[i.status] ?? 3
                  const inner = (
                    <>
                      <span className="inj-pic">
                        <Avatar name={i.name} jersey="" headshot={i.headshot} teamColor={SEV_COLOR[sev]} />
                      </span>
                      <div className="inj-info">
                        <div className="inj-top">
                          <b>{i.name}</b>
                          <span className={`tag s-${sev}`}>{i.status}</span>
                        </div>
                        <small>{[i.position, i.detail].filter(Boolean).join(' · ')}</small>
                      </div>
                    </>
                  )
                  return (
                    <li key={k} className="inj">
                      {i.playerId
                        ? <Link to={`/player/${i.playerId}`} className="inj-link">{inner}</Link>
                        : <div className="inj-link">{inner}</div>}
                    </li>
                  )
                })}
              </ul>
            )}
          </QueryState>
        </div>
        <h2 className="section">Team news</h2>
        <div className="card">
          <QueryState query={news} what="news">
            {(items) => items.length ? <NewsList items={items.slice(0, 6)} /> : <p className="hint">No recent stories.</p>}
          </QueryState>
        </div>
      </div>
    </div>
  )
}
