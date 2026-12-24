import { Link } from 'react-router-dom'
import type { GameLog } from '../../api'
import {
  FANTASY_LABELS,
  fantasyFromLogRow,
  hasFantasyLog,
  useFantasyFormat,
  type FantasyFormat,
} from '../../lib/fantasy'
import { isHot } from './hot'

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const FORMATS: FantasyFormat[] = ['ppr', 'half', 'std']

/** `totals` row is shown only when it's the full-season log (not the 5-game preview). */
export default function GameLogTable({ log, totals }: { log: GameLog; totals?: boolean }) {
  const { format, setFormat } = useFantasyFormat()

  if (!log.games.length) return <p className="msg">No games played this season.</p>

  const showFantasy = hasFantasyLog(log.names)
  const groupStart = new Set<number>()
  log.groups.reduce((at, g) => (groupStart.add(at), at + g.count), 0)
  const cls = (i: number, extra = '') => `num ${groupStart.has(i) && i > 0 ? 'gstart' : ''} ${extra}`
  const totalFpts = showFantasy && log.totals.length > 0 ? fantasyFromLogRow(log.names, log.totals, format) : null

  return (
    <div className="card ptable">
      {showFantasy && (
        <div className="fpts-bar">
          <span className="fpts-lbl">Fantasy scoring</span>
          <div className="seg fpts-seg" role="group" aria-label="Fantasy scoring format">
            {FORMATS.map((f) => (
              <button key={f} type="button" className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
                {FANTASY_LABELS[f]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={`pscroll ${totals ? 'tall' : ''}`}>
        <table className="ptab glog">
          <thead>
            {log.groups.length > 1 && (
              <tr className="group-row">
                <th />
                {log.groups.map((g) => <th key={g.title} colSpan={g.count} className="group-h">{g.title}</th>)}
                {showFantasy && <th className="group-h">Fantasy</th>}
              </tr>
            )}
            <tr>
              <th>Game</th>
              {log.labels.map((l, i) => <th key={i} className={groupStart.has(i) && i > 0 ? 'gstart' : ''}>{l}</th>)}
              {showFantasy && <th className="gstart">FPTS</th>}
            </tr>
          </thead>
          <tbody>
            {log.games.map((g) => {
              const fpts = showFantasy ? fantasyFromLogRow(log.names, g.stats, format) : null
              return (
                <tr key={g.eventId}>
                  <td>
                    <Link to={`/game/${g.eventId}`} className="gl-game">
                      <span className="wk">W{g.week}</span>
                      <img src={g.opp.logo} alt="" width={20} height={20} />
                      <span>{g.atVs} {g.opp.abbr}</span>
                      <span className={`wl wl-${g.result || 'none'}`}>{g.result || '–'}</span>
                      <small>{g.score}</small>
                      <small className="dt">{when(g.date)}</small>
                    </Link>
                  </td>
                  {g.stats.map((s, i) => <td key={i} className={cls(i, isHot(log.names[i], s) ? 'hot' : '')}>{s}</td>)}
                  {showFantasy && (
                    <td className={`num gstart fpts-cell ${fpts != null && fpts >= 20 ? 'boom' : ''}`}>
                      {fpts != null ? fpts.toFixed(1) : '–'}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
          {totals && log.totals.length > 0 && (
            <tfoot>
              <tr>
                <td>Season</td>
                {log.totals.map((s, i) => <td key={i} className={cls(i)}>{s}</td>)}
                {showFantasy && (
                  <td className="num gstart fpts-cell">{totalFpts != null ? totalFpts.toFixed(1) : '–'}</td>
                )}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
