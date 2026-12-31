import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { StatCategory } from '../../api'
import Tabs from '../../components/Tabs'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'

const SPECIALIST_POS = new Set(['K', 'PK', 'P', 'LS'])
const OFFENSE_POS = new Set(['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'OT', 'OG', 'G', 'C'])

/** Returns true if a stat string represents a non-zero number (handles "0", "0.0", "0-0", "0/0", "—"). */
function isNonZeroVal(raw?: string): boolean {
  if (!raw) return false
  const cleaned = raw.trim()
  if (!cleaned || cleaned === '-' || cleaned === '—' || cleaned === '–') return false
  const parts = cleaned.split(/[-/]/).map((p) => parseFloat(p.replace(/,/g, '').replace(/%$/, '')))
  return parts.some((n) => Number.isFinite(n) && Math.abs(n) > 0)
}

/** Checks whether a category has any meaningful non-zero stat beyond GP (games played). */
function hasMeaningfulStats(cat: StatCategory): boolean {
  const gpIndices = new Set<number>()
  cat.labels.forEach((lbl, idx) => {
    if (lbl.trim().toUpperCase() === 'GP') gpIndices.add(idx)
  })
  const rows = cat.career.length > 0 ? [cat.career, ...cat.seasons.map((s) => s.stats)] : cat.seasons.map((s) => s.stats)
  for (const row of rows) {
    for (let i = 0; i < row.length; i++) {
      if (gpIndices.has(i)) continue
      if (isNonZeroVal(row[i])) return true
    }
  }
  return false
}

/** Filters out empty/zero stat tabs and irrelevant kicking/punting/incidental-tackle tabs for a player's position. */
function filterRelevantCategories(categories: StatCategory[], position?: string): StatCategory[] {
  const pos = (position ?? '').toUpperCase()
  const isSpecialist = SPECIALIST_POS.has(pos)
  const isOffense = OFFENSE_POS.has(pos)

  const filtered = categories.filter((cat) => {
    const k = cat.name.toLowerCase()
    if (!hasMeaningfulStats(cat)) return false

    // Hide kicking & punting on non-specialists (WR, QB, RB, TE, DEF, etc.)
    if (!isSpecialist && (k === 'kicking' || k === 'punting')) return false

    // Hide incidental 1-2 tackle Defense tabs on pure offensive players (keep true two-way players!)
    if (isOffense && k === 'defensive') {
      const findTotal = (match: string) => {
        const idx = cat.labels.findIndex((l) => l.trim().toUpperCase() === match)
        if (idx < 0) return 0
        const val = cat.career[idx] ?? cat.seasons[0]?.stats[idx] ?? '0'
        return parseFloat(String(val).replace(/,/g, '')) || 0
      }
      const tot = findTotal('TOT')
      const sacks = findTotal('SACK')
      const ints = findTotal('INT')
      const pd = findTotal('PD')
      if (tot < 10 && sacks === 0 && ints === 0 && pd === 0) return false
    }

    return true
  })

  return filtered.length > 0 ? filtered : categories
}

export default function CareerTab({ categories, position }: { categories: StatCategory[]; position?: string }) {
  const relevant = useMemo(() => filterRelevantCategories(categories, position), [categories, position])
  const [name, setName] = useState(relevant[0]?.name ?? '')
  const { dir } = useTeamDirectory()

  if (!relevant.length) return <p className="msg">No career stats available.</p>
  const cat = relevant.find((c) => c.name === name) ?? relevant[0]

  return (
    <>
      {relevant.length > 1 && (
        <Tabs tabs={relevant.map((c) => ({ id: c.name, label: c.title }))} value={cat.name} onChange={setName} />
      )}
      <div className="card ptable">
        <div className="pscroll tall">
          <table className="ptab">
            <thead>
              <tr>
                <th>Season</th>
                <th>Team</th>
                {cat.labels.map((l, i) => <th key={i}>{l.trim()}</th>)}
              </tr>
            </thead>
            <tbody>
              {cat.seasons.map((s, i) => {
                const t = dir.get(s.teamId)?.team
                return (
                  <tr key={`${s.year}-${s.teamId}-${i}`}>
                    <td><b>{s.year}</b></td>
                    <td>
                      {t ? (
                        <Link to={`/team/${t.id}`} className="career-team" title={t.name}>
                          {t.logo && <img src={t.logo} alt="" width={18} height={18} />}
                          <span>{t.abbr}</span>
                        </Link>
                      ) : (
                        <span className="num">–</span>
                      )}
                    </td>
                    {s.stats.map((v, j) => <td key={j} className="num">{v}</td>)}
                  </tr>
                )
              })}
            </tbody>
            {cat.career.length > 0 && (
              <tfoot>
                <tr>
                  <td>Career</td>
                  <td />
                  {cat.career.map((v, j) => <td key={j} className="num">{v}</td>)}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  )
}
