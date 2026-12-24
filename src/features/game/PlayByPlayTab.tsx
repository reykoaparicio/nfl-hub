import { useMemo, useState } from 'react'
import type { GameDetail, Play } from '../../api'
import Tabs from '../../components/Tabs'

type Filter = 'all' | 'scoring' | 'big' | 'turnovers' | 'fourth' | 'redzone'

const TEST: Record<Filter, (p: Play) => boolean> = {
  all: () => true,
  scoring: (p) => p.scoring,
  big: (p) => p.bigPlay,
  turnovers: (p) => p.turnover,
  fourth: (p) => p.fourthDown,
  redzone: (p) => p.redZone,
}

export default function PlayByPlayTab({ d }: { d: GameDetail }) {
  const [filter, setFilter] = useState<Filter>('all')

  const counts = useMemo(() => {
    const all = d.drives.flatMap((dr) => dr.plays)
    return {
      scoring: all.filter(TEST.scoring).length,
      big: all.filter(TEST.big).length,
      turnovers: all.filter(TEST.turnovers).length,
      fourth: all.filter(TEST.fourth).length,
      redzone: all.filter(TEST.redzone).length,
    }
  }, [d.drives])

  if (!d.drives.length) return <p className="msg">Play-by-play isn’t available yet.</p>

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All plays' },
    { id: 'scoring', label: `Scoring (${counts.scoring})` },
    { id: 'big', label: `Big plays (${counts.big})` },
    { id: 'turnovers', label: `Turnovers (${counts.turnovers})` },
    { id: 'fourth', label: `4th downs (${counts.fourth})` },
    { id: 'redzone', label: `Red Zone (${counts.redzone})` },
  ]

  const drives = [...d.drives]
    .reverse()
    .map((dr) => ({ ...dr, plays: dr.plays.filter(TEST[filter]).reverse() }))
    .filter((dr) => dr.plays.length)

  return (
    <>
      <Tabs tabs={filters} value={filter} onChange={setFilter} />
      {drives.length === 0 && <p className="msg">No plays match this filter.</p>}
      {drives.map((dr) => (
        <div className="card list drive" key={dr.id}>
          <div className="drive-h">
            <img src={dr.teamLogo} alt="" width={24} height={24} />
            <b>{dr.teamAbbr}</b><span>{dr.result}</span><small>{dr.summary}</small>
          </div>
          {dr.plays.map((p) => (
            <div key={p.id} className={`pbp ${p.scoring ? 'score' : ''} ${p.turnover ? 'turn' : ''} ${p.bigPlay && !p.scoring ? 'big' : ''}`}>
              <small className="when">Q{p.period} {p.clock}</small>
              <div>
                {p.down && <small className="down">{p.down}</small>}
                <div>{p.text}</div>
              </div>
              <div className="pbp-tags">
                {p.scoring && <span className="tag">TD/FG</span>}
                {p.bigPlay && <span className="tag tag-big">+{p.yards} YDS</span>}
                {p.fourthDown && <span className="tag tag-4th">4TH</span>}
                {p.turnover && <span className="tag s-0">TO</span>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </>
  )
}
