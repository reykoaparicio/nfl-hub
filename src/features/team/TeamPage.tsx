import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QueryState from '../../components/QueryState'
import Tabs from '../../components/Tabs'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useStandingsQuery } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import CityBackdrop from '../player/CityBackdrop'
import StandingsTable from '../standings/StandingsTable'
import DepthChartTab from './DepthChartTab'
import OverviewTab from './OverviewTab'
import RosterTab from './RosterTab'
import ScheduleList from './ScheduleList'
import TeamHeader from './TeamHeader'
import { useRoster, useSchedule } from './useTeam'

type Tab = 'overview' | 'schedule' | 'depth' | 'roster' | 'standings'
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'depth', label: 'Depth Chart' },
  { id: 'roster', label: 'Roster' },
  { id: 'standings', label: 'Standings' },
]

function ConferenceTable({ teamId }: { teamId: string }) {
  const q = useStandingsQuery()
  return (
    <QueryState query={q} what="standings">
      {(s) => {
        const conf = s.conferences.find((c) => c.seeds.some((r) => r.team.id === teamId))
        const div = conf?.divisions.find((d) => d.rows.some((r) => r.team.id === teamId))
        return (
          <>
            {div && <div className="card"><h3>{div.name}</h3><StandingsTable rows={div.rows} highlight={[teamId]} /></div>}
            {conf && <div className="card"><h3>{conf.name} playoff picture</h3><StandingsTable rows={conf.seeds} showSeed showCutoff highlight={[teamId]} /></div>}
          </>
        )
      }}
    </QueryState>
  )
}

export default function TeamPage() {
  const { id = '' } = useParams()
  const [tab, setTab] = useState<Tab>('overview')
  const { user } = useAuth()
  const { prefs } = useUserPrefs(user?.uid)
  const schedule = useSchedule(id)
  const roster = useRoster(id)

  const team = schedule.data?.profile.team
  const color = readableColor(team?.color ?? '#555')
  useDocumentTitle(team?.name ?? 'Team')

  return (
    <>
      {team && prefs.showCityStickers && (
        <CityBackdrop teamAbbr={team.abbr} teamName={team.name} color={color} />
      )}
      <div className="player-page-content">
        <Link to="/" className="back">‹ Scores</Link>
        <QueryState query={schedule} what="team">
          {(sched) => {
            const p = sched.profile
            return (
              <>
                <TeamHeader p={p} coach={roster.data?.coach} />
                <Tabs tabs={TABS} value={tab} onChange={setTab} />
                {tab === 'overview' && <OverviewTab profile={p} schedule={sched} />}
                {tab === 'schedule' && <ScheduleList schedule={sched} teamId={id} />}
                {tab === 'depth' && <DepthChartTab team={p.team} color={readableColor(p.team.color)} />}
                {tab === 'standings' && <ConferenceTable teamId={id} />}
                {tab === 'roster' && (
                  <QueryState query={roster} what="roster" variant="table">
                    {(r) => <RosterTab roster={r} color={readableColor(p.team.color)} />}
                  </QueryState>
                )}
              </>
            )
          }}
        </QueryState>
      </div>
    </>
  )
}
