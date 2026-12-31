import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { StandingRow } from '../../api'
import { useLeague } from '../../lib/league'
import { getClinchInfo, HUNT_INFO } from './clincher'

const PLAYOFF_SPOTS = 7

interface Props {
  rows: StandingRow[]
  showSeed?: boolean
  showCutoff?: boolean
  highlight?: string[]
}

function diffClass(diff: string): string {
  const n = Number(String(diff).replace(/^\+/, ''))
  if (Number.isNaN(n) || n === 0) return ''
  return n > 0 ? 'diff-pos' : 'diff-neg'
}

function streakClass(streak: string): string {
  if (/^W/i.test(streak)) return 'strk-w'
  if (/^L/i.test(streak)) return 'strk-l'
  return ''
}

function tiebreakerTip(r: StandingRow, isCfb: boolean): string {
  const parts = [
    r.seed != null && !isCfb ? `Seed #${r.seed}` : null,
    `Rec ${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}`,
    r.conf ? `Conf ${r.conf}` : null,
    !isCfb && r.div ? `Div ${r.div}` : null,
    r.road ? `Road ${r.road}` : null,
    r.diff ? `Diff ${r.diff}` : null,
  ].filter(Boolean)
  if (isCfb) {
    return `${r.team.name} · ${parts.join(' · ')}`
  }
  const role =
    r.seed === 1 ? 'Conference #1 Seed (First-Round Bye)'
      : r.seed != null && r.seed <= 4 ? 'Division Leader Seed (#1–#4)'
        : r.seed != null && r.seed <= 7 ? 'Wild Card Seed (#5–#7)'
          : 'Outside Playoff Field'
  return `${role} · ${parts.join(' · ')} — NFL Tiebreakers: Head-to-Head → Division → Common Games → Conference → Strength of Victory`
}

export default function StandingsTable({ rows, showSeed, showCutoff, highlight = [] }: Props) {
  const { isCfb } = useLeague()
  const colSpan = showSeed ? 14 : 13

  return (
    <div className="scroll">
      <table className="standings">
        <thead>
          <tr>
            {showSeed && <th title="Official NFL Playoff Seed (#1–#7 advance)">SEED</th>}
            <th className="l">Team</th>
            <th>W</th><th>L</th><th className="col-opt">T</th><th>PCT</th>
            <th className="col-opt">PF</th><th className="col-opt">PA</th><th>DIFF</th>
            <th>STRK</th><th className="col-opt">HOME</th><th>ROAD</th><th>DIV</th><th className="col-opt">CONF</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const clinch = isCfb ? null : getClinchInfo(r.clincher)
            const inPlayoffs = !isCfb && r.seed != null && r.seed <= PLAYOFF_SPOTS
            const eliminated = clinch?.tone === 'out'
            const fighting = !isCfb && !inPlayoffs && !eliminated && r.seed != null
            const badge = clinch ?? (fighting ? HUNT_INFO : null)
            const barClass = inPlayoffs ? 'in' : fighting ? 'hunt' : ''
            const afterCutoff = Boolean(!isCfb && showCutoff && idx === PLAYOFF_SPOTS)
            const tbTip = tiebreakerTip(r, isCfb)
            const seedTier =
              r.seed === 1 ? 'top'
                : r.seed != null && r.seed <= 4 ? 'div'
                  : r.seed != null && r.seed <= 7 ? 'wc'
                    : 'out'

            return (
              <Fragment key={r.team.id}>
                {afterCutoff && (
                  <tr className="cutoff-row" aria-label="Playoff cutoff">
                    <td colSpan={colSpan}><span>Playoff Cutoff (Top 7 Advance)</span></td>
                  </tr>
                )}
                <tr className={highlight.includes(r.team.id) ? 'hl' : ''}>
                  {showSeed && (
                    <td>
                      {r.seed != null ? (
                        <span className={`seed-tag seed-${seedTier}`} title={tbTip}>
                          #{r.seed}
                        </span>
                      ) : '–'}
                    </td>
                  )}
                  <td className={`l team ${barClass}`} title={tbTip}>
                    <img src={r.team.logo} alt="" width={22} height={22} />
                    <Link to={`/team/${r.team.id}`}>{r.team.name}</Link>
                    {badge && (
                      <span className={`clinch-badge clinch-${badge.tone}`} title={`${badge.detail} · ${tbTip}`} aria-label={badge.detail}>
                        {badge.short}
                      </span>
                    )}
                  </td>
                  <td>{r.wins}</td><td>{r.losses}</td><td className="col-opt">{r.ties}</td><td>{r.pct}</td>
                  <td className="col-opt">{r.pf}</td><td className="col-opt">{r.pa}</td>
                  <td className={diffClass(r.diff)}>{r.diff}</td>
                  <td>{r.streak ? <span className={`strk-pill ${streakClass(r.streak)}`}>{r.streak}</span> : '–'}</td>
                  <td className="col-opt">{r.home || '–'}</td>
                  <td className="split-col">{r.road || '–'}</td>
                  <td className="split-col">{r.div || '–'}</td>
                  <td className="col-opt">{r.conf || '–'}</td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
