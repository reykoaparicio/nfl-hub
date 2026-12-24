import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Roster } from '../../api'
import Tabs from '../../components/Tabs'
import Avatar from '../game/Avatar'

const byJersey = (a: { jersey: string }, b: { jersey: string }) =>
  (Number(a.jersey) || 999) - (Number(b.jersey) || 999)

export default function RosterTab({ roster, color }: { roster: Roster; color: string }) {
  const [group, setGroup] = useState('offense')
  const [q, setQ] = useState('')
  const tabs = roster.groups.map((g) => ({ id: g.id, label: `${g.name} (${g.players.length})` }))
  const current = roster.groups.find((g) => g.id === group) ?? roster.groups[0]
  const players = useMemo(() => {
    const term = q.trim().toLowerCase()
    const pool = term
      ? [...new Map(roster.groups.flatMap((g) => g.players).map((p) => [p.id, p])).values()]
      : (current?.players ?? [])
    return [...pool]
      .filter((p) => !term || `${p.name} ${p.position} ${p.jersey}`.toLowerCase().includes(term))
      .sort(byJersey)
  }, [roster.groups, current, q])
  if (!current) return <p className="msg">Roster isn’t available.</p>

  return (
    <>
      <div className="player-controls">
        <Tabs tabs={tabs} value={current.id} onChange={setGroup} />
        <input className="roster-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, position, #" aria-label="Filter roster" />
      </div>
      <div className="card ptable">
        <div className="pscroll tall">
          <table className="ptab roster">
            <thead><tr><th>Player</th><th>POS</th><th>AGE</th><th>HT</th><th>WT</th><th>EXP</th><th>COLLEGE</th></tr></thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="pcell">
                      <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={color} />
                      <div><Link to={`/player/${p.id}`} className="pname">{p.name}</Link><small>{p.jersey && `#${p.jersey}`}</small></div>
                    </div>
                  </td>
                  <td className="num">{p.position}</td>
                  <td className="num">{p.age ?? '–'}</td>
                  <td className="num">{p.height}</td>
                  <td className="num">{p.weight}</td>
                  <td className="num">{p.experience === 0 ? 'R' : p.experience ?? '–'}</td>
                  <td className="num college">{p.college}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {players.length === 0 && <p className="hint">No players match.</p>}
        </div>
      </div>
    </>
  )
}
