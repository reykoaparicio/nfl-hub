import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { PlayerTable } from '../../api'
import { fantasyFromBoxRow, useFantasyFormat } from '../../lib/fantasy'
import Avatar from './Avatar'

const COLLAPSED_ROWS = 6

/** Cells worth calling out: big yardage days and any touchdown. */
function isHot(table: PlayerTable, label: string, value: string): boolean {
  const n = parseFloat(value)
  if (!Number.isFinite(n)) return false
  if (label === 'TD') return n >= 1
  if (label !== 'YDS') return false
  return table.category === 'passing' ? n >= 300 : table.category !== 'defensive' && n >= 100
}

export default function PlayerCard({ table, teamColor }: { table: PlayerTable; teamColor: string }) {
  const [open, setOpen] = useState(false)
  const { format } = useFantasyFormat()
  const collapsible = table.rows.length > COLLAPSED_ROWS + 1
  const rows = collapsible && !open ? table.rows.slice(0, COLLAPSED_ROWS) : table.rows
  const showFpts = table.category !== 'defensive'

  return (
    <div className="card ptable">
      <h3>{table.teamAbbr} · {table.title}</h3>
      <div className={`pscroll ${open ? 'tall' : ''}`}>
        <table className="ptab">
          <thead>
            <tr>
              <th>Player</th>
              {table.labels.map((l) => <th key={l}>{l}</th>)}
              {showFpts && <th className="gstart">FPTS</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const fpts = showFpts ? fantasyFromBoxRow(table.category, table.labels, r.stats, format) : null
              return (
                <tr key={r.id}>
                  <td>
                    <div className="pcell">
                      <Avatar name={r.name} jersey={r.jersey} headshot={r.headshot} teamColor={teamColor} />
                      <div>
                        <Link to={`/player/${r.id}`} className="pname">{r.name}</Link>
                        <small>{[r.jersey && `#${r.jersey}`, r.position].filter(Boolean).join(' · ')}</small>
                      </div>
                    </div>
                  </td>
                  {r.stats.map((s, i) => (
                    <td key={i} className={`num ${isHot(table, table.labels[i], s) ? 'hot' : ''}`}>{s}</td>
                  ))}
                  {showFpts && (
                    <td className={`num gstart fpts-cell ${fpts != null && fpts >= 18 ? 'boom' : ''}`}>
                      {fpts != null ? fpts.toFixed(1) : '–'}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {collapsible && (
        <button className="showall" onClick={() => setOpen(!open)}>
          {open ? 'Show less' : `Show all (${table.rows.length})`}
        </button>
      )}
    </div>
  )
}
