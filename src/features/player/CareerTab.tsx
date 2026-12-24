import { useState } from 'react'
import type { StatCategory } from '../../api'
import Tabs from '../../components/Tabs'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'

export default function CareerTab({ categories }: { categories: StatCategory[] }) {
  const [name, setName] = useState(categories[0]?.name ?? '')
  const { dir } = useTeamDirectory()
  if (!categories.length) return <p className="msg">No career stats available.</p>
  const cat = categories.find((c) => c.name === name) ?? categories[0]

  return (
    <>
      <Tabs tabs={categories.map((c) => ({ id: c.name, label: c.title }))} value={cat.name} onChange={setName} />
      <div className="card ptable">
        <div className="pscroll tall">
          <table className="ptab">
            <thead><tr><th>Season</th><th>Team</th>{cat.labels.map((l, i) => <th key={i}>{l}</th>)}</tr></thead>
            <tbody>
              {cat.seasons.map((s, i) => (
                <tr key={i}>
                  <td><b>{s.year}</b></td>
                  <td className="num">{dir.get(s.teamId)?.team.abbr ?? '–'}</td>
                  {s.stats.map((v, j) => <td key={j} className="num">{v}</td>)}
                </tr>
              ))}
            </tbody>
            {cat.career.length > 0 && (
              <tfoot><tr><td>Career</td><td />{cat.career.map((v, j) => <td key={j} className="num">{v}</td>)}</tr></tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  )
}
