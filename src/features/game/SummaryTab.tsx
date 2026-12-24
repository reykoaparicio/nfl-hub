import type { GameDetail } from '../../api'
import { readableColor } from '../../lib/color'
import ScoreTimeline from './ScoreTimeline'

const qTitle = (p: number) => (p <= 4 ? `Quarter ${p}` : p === 5 ? 'Overtime' : `Overtime ${p - 4}`)

function playBadge(type: string): { label: string; cls: string } {
  const t = type.toLowerCase()
  if (t.includes('touchdown') || t === 'td') return { label: 'TD', cls: 'pt-td' }
  if (t.includes('field goal') || t === 'fg') return { label: 'FG', cls: 'pt-fg' }
  if (t.includes('safety')) return { label: 'SAF', cls: 'pt-saf' }
  return { label: type.slice(0, 6).toUpperCase(), cls: 'pt-other' }
}

export default function SummaryTab({ d }: { d: GameDetail }) {
  if (!d.scoring.length) return <p className="msg">No scoring yet.</p>

  const colorMap = new Map<string, string>([
    [d.game.away.team.abbr, readableColor(d.game.away.team.color)],
    [d.game.home.team.abbr, readableColor(d.game.home.team.color)],
  ])

  const byQuarter = new Map<number, typeof d.scoring>()
  for (const p of d.scoring) {
    byQuarter.set(p.period, [...(byQuarter.get(p.period) ?? []), p])
  }

  return (
    <>
      <ScoreTimeline d={d} />
      <div className="card list scoring-summary">
        {[...byQuarter].map(([period, plays]) => (
          <div key={period}>
            <div className="play-q-head">
              <span>{qTitle(period)}</span>
              <small>{plays.length} {plays.length === 1 ? 'score' : 'scores'}</small>
            </div>
            {plays.map((p) => {
              const c = colorMap.get(p.teamAbbr) ?? 'var(--accent)'
              const badge = playBadge(p.type)
              return (
                <div className="play play-accented" key={p.id} style={{ boxShadow: `inset 3px 0 ${c}` }}>
                  <img src={p.teamLogo} alt={p.teamAbbr} width={28} height={28} />
                  <div className="ptext">
                    <div className="play-top">
                      <span className={`play-badge ${badge.cls}`}>{badge.label}</span>
                      <b>{p.type}</b>
                      <small>{p.clock}</small>
                    </div>
                    <div className="play-desc">{p.text}</div>
                  </div>
                  <div className="pscore">
                    <span>{p.away}</span>
                    <small>–</small>
                    <span>{p.home}</span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </>
  )
}
