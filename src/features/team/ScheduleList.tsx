import { Link } from 'react-router-dom'
import type { Schedule } from '../../api'
import { kickoffLocal } from '../../lib/format'
import { toResult, type Result } from './scheduleUtils'

const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function ResultChip({ outcome }: { outcome: Result['outcome'] }) {
  return outcome ? <span className={`wl wl-${outcome}`}>{outcome}</span> : <span className="wl wl-none">–</span>
}

export function ScheduleRow({ r }: { r: Result }) {
  const { game } = r.item
  const opp = r.us === 'home' ? game.away : game.home
  return (
    <Link to={`/game/${game.id}`} className="sched-row">
      <span className="wk">{r.item.seasonType === 3 ? 'PO' : `W${r.item.week}`}</span>
      <span className="dt">{dateLabel(game.date)}</span>
      <span className="opp">
        <img src={opp.team.logo} alt="" width={24} height={24} />
        <span className="at">{r.us === 'home' ? 'vs' : '@'}</span> {opp.team.name}
        <small>{opp.record}</small>
      </span>
      <span className="res">
        {game.state === 'pre'
          ? <>{kickoffLocal(game.date)}{game.networks[0] && <small>{game.networks[0]}</small>}</>
          : game.state === 'in'
            ? <><span className="live-dot" />{r.score} <small>{game.statusText}</small></>
            : <><ResultChip outcome={r.outcome} /> {r.score}</>}
      </span>
    </Link>
  )
}

export default function ScheduleList({ schedule, teamId }: { schedule: Schedule; teamId: string }) {
  const results = schedule.items.map((i) => toResult(i, teamId))
  // The bye week isn't an event, so splice a marker in where it falls.
  const rows: React.ReactNode[] = []
  let byeShown = false
  for (const r of results) {
    if (!byeShown && schedule.byeWeek && r.item.seasonType === 2 && r.item.week > schedule.byeWeek) {
      rows.push(<div className="sched-row bye" key="bye"><span className="wk">W{schedule.byeWeek}</span><span>Bye week</span></div>)
      byeShown = true
    }
    rows.push(<ScheduleRow key={r.item.game.id} r={r} />)
  }
  return <div className="card list sched">{rows}</div>
}
