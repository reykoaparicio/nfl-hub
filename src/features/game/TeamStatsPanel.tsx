import type { GameDetail, TeamStatLine } from '../../api'
import { readableColor } from '../../lib/color'

interface Group { title: string; rows: string[]; children?: Record<string, string[]> }

// Order + grouping of ESPN stat keys. Anything not listed falls into "Other".
const GROUPS: Group[] = [
  { title: 'Overview', rows: ['possessionTime', 'totalYards', 'yardsPerPlay', 'turnovers'] },
  {
    title: 'Downs',
    rows: ['firstDowns', 'thirdDownEff', 'fourthDownEff'],
    children: { firstDowns: ['firstDownsPassing', 'firstDownsRushing', 'firstDownsPenalty'] },
  },
  {
    title: 'Offense',
    rows: ['netPassingYards', 'completionAttempts', 'yardsPerPass', 'rushingYards', 'rushingAttempts',
      'yardsPerRushAttempt', 'redZoneAttempts', 'sacksYardsLost', 'totalPenaltiesYards', 'interceptions', 'fumblesLost'],
  },
]
// For these, the smaller number wins.
const LOWER_IS_BETTER = new Set(['turnovers', 'interceptions', 'fumblesLost', 'sacksYardsLost', 'totalPenaltiesYards'])

type Winner = 'away' | 'home' | null
function winner(s: TeamStatLine): Winner {
  if (s.awayValue == null || s.homeValue == null || s.awayValue === s.homeValue) return null
  const awayHigher = s.awayValue > s.homeValue
  return awayHigher !== LOWER_IS_BETTER.has(s.name) ? 'away' : 'home'
}

function Bar({ s, awayColor, homeColor }: { s: TeamStatLine; awayColor: string; homeColor: string }) {
  const a = Math.max(s.awayValue ?? 0, 0)
  const h = Math.max(s.homeValue ?? 0, 0)
  const total = a + h
  if (total <= 0) return <div className="cmp-bar empty" />
  const w = winner(s)
  // Scale to a fixed 1000 so the segments always fill the track — ratio stats like 0.42
  // would otherwise give flex-grow values summing below 1 and leave the bar partly empty.
  const grow = (v: number) => `${Math.round((v / total) * 1000)} 1 0`
  return (
    <div className="cmp-bar" aria-hidden>
      <span className="seg left" style={{ flex: grow(a), background: w === 'home' ? '#3a3f48' : awayColor }} />
      <span className="seg right" style={{ flex: grow(h), background: w === 'away' ? '#3a3f48' : homeColor }} />
    </div>
  )
}

export default function TeamStatsPanel({ d }: { d: GameDetail }) {
  if (!d.stats.length) return <p className="msg">Team stats aren’t available yet.</p>
  const byName = new Map(d.stats.map((s) => [s.name, s]))
  const listed = new Set(GROUPS.flatMap((g) => [...g.rows, ...Object.values(g.children ?? {}).flat()]))
  const groups = [
    ...GROUPS,
    { title: 'Other', rows: d.stats.filter((s) => !listed.has(s.name)).map((s) => s.name) },
  ]
  const awayColor = readableColor(d.game.away.team.color)
  const homeColor = readableColor(d.game.home.team.color)

  return (
    <div className="card statpanel">
      <div className="stat-teams">
        <span style={{ color: awayColor }}>{d.game.away.team.abbr}</span>
        <span style={{ color: homeColor }}>{d.game.home.team.abbr}</span>
      </div>
      {groups.map((g) => {
        const rows = g.rows.map((n) => byName.get(n)).filter((s): s is TeamStatLine => !!s)
        if (!rows.length) return null
        return (
          <section key={g.title}>
            <h4 className="stat-h">{g.title}</h4>
            {rows.map((s) => {
              const w = winner(s)
              return (
                <div key={s.name}>
                  <div className="cmp">
                    <b className={`num ${w === 'away' ? 'lead' : ''}`}>{s.away}</b>
                    <span className="lbl">{s.label}</span>
                    <b className={`num ${w === 'home' ? 'lead' : ''}`}>{s.home}</b>
                  </div>
                  <Bar s={s} awayColor={awayColor} homeColor={homeColor} />
                  {(g.children?.[s.name] ?? []).map((c) => {
                    const cs = byName.get(c)
                    return cs && (
                      <div className="cmp sub" key={c}>
                        <span className="num">{cs.away}</span><span className="lbl">{cs.label}</span><span className="num">{cs.home}</span>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
