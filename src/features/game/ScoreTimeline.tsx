import { useMemo, useState } from 'react'
import type { GameDetail, ScoringPlay } from '../../api'
import { readableColor } from '../../lib/color'

type ChartMode = 'momentum' | 'score'

function playMinutes(period: number, clock: string): number {
  const m = /(\d+):(\d{2})/.exec(clock)
  const mins = m ? Number(m[1]) + Number(m[2]) / 60 : 0
  const periodLen = period <= 4 ? 15 : (mins > 10 ? 15 : 10)
  const elapsedInPeriod = Math.max(0, periodLen - mins)
  if (period <= 4) return (period - 1) * 15 + elapsedInPeriod
  return 60 + (period - 5) * 10 + Math.min(10, (elapsedInPeriod / periodLen) * 10)
}

/** Smooth logistic win probability for Away (0..100) from score margin + time remaining + momentum nudge. */
function awayWinPct(margin: number, elapsedMin: number, totalMins: number, nudge = 0): number {
  const remainingFrac = Math.max(0.04, (totalMins - elapsedMin) / totalMins)
  // Early in game a 7-pt lead is ~68%; late in Q4 a 7-pt lead approaches ~93%.
  const spread = 4.2 + 9.2 * Math.sqrt(remainingFrac)
  const z = (margin + nudge) / spread
  const p = 1 / (1 + Math.exp(-z))
  return Math.max(3, Math.min(97, Math.round(p * 100)))
}

interface EventNode {
  id: string
  t: number
  period: number
  clock: string
  away: number
  home: number
  awayPct: number
  delta: number
  isAway: boolean
  kind: 'score' | 'turnover'
  type: string
  text: string
  teamAbbr: string
  teamLogo: string
}

/** Monotone horizontal-handle cubic curve: silky smooth up-and-down waves with zero overshoot. */
function smoothWave(coords: [number, number][]): string {
  if (coords.length === 0) return ''
  let d = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`
  for (let i = 1; i < coords.length; i++) {
    const [x0, y0] = coords[i - 1]
    const [x1, y1] = coords[i]
    const cx = ((x0 + x1) / 2).toFixed(1)
    d += ` C ${cx} ${y0.toFixed(1)}, ${cx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d
}

export default function ScoreTimeline({ d }: { d: GameDetail }) {
  const [mode, setMode] = useState<ChartMode>('momentum')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const [lockedIdx, setLockedIdx] = useState<number | null>(null)

  const away = d.game.away
  const home = d.game.home
  const awayColor = readableColor(away.team.color)
  const homeColor = readableColor(home.team.color)

  const analysis = useMemo(() => {
    const maxPeriod = Math.max(4, ...d.scoring.map((s) => s.period))
    const totalMins = maxPeriod <= 4 ? 60 : 60 + (maxPeriod - 4) * 10

    // Gather scoring plays with point deltas
    const rawEvents: Omit<EventNode, 'awayPct'>[] = []
    let prevAway = 0
    let prevHome = 0
    let prevLeader: 'away' | 'home' | 'tie' = 'tie'
    let leadChanges = 0
    let ties = 0
    let maxLeadTeam: string | null = null
    let maxLeadPts = 0

    for (const p of d.scoring) {
      const dAway = Math.max(0, p.away - prevAway)
      const dHome = Math.max(0, p.home - prevHome)
      const isAway = dAway > 0 ? true : dHome > 0 ? false : p.teamAbbr === away.team.abbr
      const delta = isAway ? dAway : dHome

      const curLeader: 'away' | 'home' | 'tie' = p.away > p.home ? 'away' : p.home > p.away ? 'home' : 'tie'
      if (curLeader === 'tie' && (p.away > 0 || p.home > 0)) ties++
      else if (curLeader !== 'tie' && prevLeader !== 'tie' && curLeader !== prevLeader) leadChanges++
      if (curLeader !== 'tie') prevLeader = curLeader

      const diff = Math.abs(p.away - p.home)
      if (diff > maxLeadPts) {
        maxLeadPts = diff
        maxLeadTeam = p.away > p.home ? away.team.abbr : home.team.abbr
      }

      rawEvents.push({
        id: p.id,
        t: playMinutes(p.period, p.clock),
        period: p.period,
        clock: p.clock,
        away: p.away,
        home: p.home,
        delta,
        isAway,
        kind: 'score',
        type: p.type,
        text: p.text,
        teamAbbr: p.teamAbbr,
        teamLogo: p.teamLogo,
      })
      prevAway = p.away
      prevHome = p.home
    }

    // Splice non-scoring turnovers from drives to capture real momentum swings!
    const scoreIds = new Set(d.scoring.map((s) => s.id))
    for (const dr of d.drives) {
      for (const pl of dr.plays) {
        if (!pl.turnover || pl.scoring || scoreIds.has(pl.id)) continue
        const t = playMinutes(pl.period, pl.clock)
        // Find score right before this turnover
        let sAway = 0
        let sHome = 0
        for (const ev of rawEvents) {
          if (ev.t <= t) {
            sAway = ev.away
            sHome = ev.home
          }
        }
        // The team *recovering* the turnover gains momentum (opposite of the drive's offensive team)
        const offenseIsAway = dr.teamAbbr === away.team.abbr
        const beneficiaryIsAway = !offenseIsAway
        const benTeam = beneficiaryIsAway ? away.team : home.team
        rawEvents.push({
          id: `to-${pl.id}`,
          t,
          period: pl.period,
          clock: pl.clock,
          away: sAway,
          home: sHome,
          delta: 0,
          isAway: beneficiaryIsAway,
          kind: 'turnover',
          type: 'Turnover',
          text: pl.text,
          teamAbbr: benTeam.abbr,
          teamLogo: benTeam.logo,
        })
      }
    }

    rawEvents.sort((a, b) => a.t - b.t)

    const nodes: EventNode[] = rawEvents.map((ev) => {
      const margin = ev.away - ev.home
      const nudge = ev.kind === 'turnover' ? (ev.isAway ? 4.2 : -4.2) : (ev.isAway ? 0.6 : -0.6)
      return {
        ...ev,
        awayPct: awayWinPct(margin, ev.t, totalMins, nudge),
      }
    })

    const scoreNodes = nodes.filter((n) => n.kind === 'score')
    return { nodes, scoreNodes, maxPeriod, totalMins, leadChanges, ties, maxLeadTeam, maxLeadPts }
  }, [d.scoring, d.drives, away.team, home.team])

  if (analysis.scoreNodes.length === 0) return null

  const { nodes, scoreNodes, maxPeriod, totalMins, leadChanges, ties, maxLeadTeam, maxLeadPts } = analysis
  const activeList = mode === 'momentum' ? nodes : scoreNodes
  const safeIdx = Math.min(hoverIdx ?? lockedIdx ?? activeList.length - 1, activeList.length - 1)
  const selected = activeList[safeIdx]

  const W = 760
  const H = 264
  const padL = 52
  const padR = 54
  const padT = 24
  const padB = 30
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const midY = padT + plotH / 2

  const xOf = (min: number) => padL + (Math.min(min, totalMins) / totalMins) * plotW

  const endMin = d.game.state === 'post' ? totalMins : Math.max(nodes[nodes.length - 1].t + 1.5, 2)
  const endX = xOf(endMin)

  // Momentum wave coordinates (50% start -> every event -> final result)
  const yPct = (pct: number) => padT + ((100 - pct) / 100) * plotH
  const finalAwayScore = d.game.away.score ?? scoreNodes[scoreNodes.length - 1].away
  const finalHomeScore = d.game.home.score ?? scoreNodes[scoreNodes.length - 1].home
  const finalPct =
    d.game.state === 'post'
      ? (finalAwayScore > finalHomeScore ? 99 : finalHomeScore > finalAwayScore ? 1 : 50)
      : nodes[nodes.length - 1].awayPct

  const waveCoords: [number, number][] = [
    [xOf(0), yPct(50)],
    ...nodes.map((n): [number, number] => [xOf(n.t), yPct(n.awayPct)]),
    [endX, yPct(finalPct)],
  ]
  const wavePath = smoothWave(waveCoords)
  const waveArea = `${wavePath} L ${endX} ${midY} L ${xOf(0)} ${midY} Z`

  // Score progression coordinates (for Score mode)
  const maxPts = Math.max(14, ...scoreNodes.map((s) => Math.max(s.away, s.home)))
  const yStep = maxPts <= 28 ? 7 : maxPts <= 49 ? 10 : 14
  const yMax = Math.ceil((maxPts + 2) / yStep) * yStep
  const yPts = (val: number) => padT + plotH - (val / yMax) * plotH

  const buildScorePath = (pick: (p: ScoringPlay | EventNode) => number) => {
    const coords: [number, number][] = [[xOf(0), yPts(0)]]
    let lastVal = 0
    for (const item of scoreNodes) {
      const val = pick(item)
      const x = xOf(item.t)
      coords.push([x, yPts(val)])
      lastVal = val
    }
    coords.push([endX, yPts(lastVal)])
    const line = smoothWave(coords)
    const area = `${line} L ${endX} ${yPts(0)} L ${xOf(0)} ${yPts(0)} Z`
    return { line, area, lastVal }
  }
  const awayScorePath = buildScorePath((p) => p.away)
  const homeScorePath = buildScorePath((p) => p.home)

  const quarters = [
    { label: 'Q1', start: 0, len: 15 },
    { label: 'Q2', start: 15, len: 15 },
    { label: 'Q3', start: 30, len: 15 },
    { label: 'Q4', start: 45, len: 15 },
    ...(maxPeriod > 4 ? [{ label: 'OT', start: 60, len: (maxPeriod - 4) * 10 }] : []),
  ]

  const selX = xOf(selected.t)
  const selColor = selected.isAway ? awayColor : homeColor
  const selDiff = selected.away - selected.home
  const selMargin =
    selDiff === 0
      ? 'TIED'
      : selDiff > 0
        ? `${away.team.abbr} +${selDiff}`
        : `${home.team.abbr} +${Math.abs(selDiff)}`
  const selFavAbbr = selected.awayPct >= 50 ? away.team.abbr : home.team.abbr
  const selFavPct = selected.awayPct >= 50 ? selected.awayPct : 100 - selected.awayPct

  const stepPlay = (dir: -1 | 1) => {
    const next = Math.max(0, Math.min(activeList.length - 1, safeIdx + dir))
    setLockedIdx(next)
    setHoverIdx(null)
  }

  const yScoreTicks: number[] = []
  for (let v = 0; v <= yMax; v += yStep) yScoreTicks.push(v)

  return (
    <section className="card tl-pro">
      <div className="tl-pro-top">
        <div className="tl-pro-title">
          <h3>{mode === 'momentum' ? 'Game Momentum & Scoring Swings' : 'Scoring Progression'}</h3>
          <div className="tl-metrics">
            <span><b>{leadChanges}</b> {leadChanges === 1 ? 'Lead change' : 'Lead changes'}</span>
            <span><b>{ties}</b> {ties === 1 ? 'Tie' : 'Ties'}</span>
            {maxLeadTeam && maxLeadPts > 0 && (
              <span>Max lead <b>{maxLeadTeam} +{maxLeadPts}</b></span>
            )}
          </div>
        </div>

        <div className="tl-right-ctrls">
          <div className="tl-legend-pro">
            <span className="tl-team-pill" style={{ borderColor: `${awayColor}77` }}>
              <i style={{ background: awayColor }} />
              <img src={away.team.logo} alt="" width={16} height={16} />
              <b>{away.team.abbr}</b>
              <span className="num">{finalAwayScore}</span>
            </span>
            <span className="tl-team-pill" style={{ borderColor: `${homeColor}77` }}>
              <i style={{ background: homeColor }} />
              <img src={home.team.logo} alt="" width={16} height={16} />
              <b>{home.team.abbr}</b>
              <span className="num">{finalHomeScore}</span>
            </span>
          </div>

          <div className="seg fpts-seg" role="group" aria-label="Chart view">
            <button
              type="button"
              className={mode === 'momentum' ? 'on' : ''}
              onClick={() => { setMode('momentum'); setLockedIdx(null); setHoverIdx(null) }}
            >
              Momentum
            </button>
            <button
              type="button"
              className={mode === 'score' ? 'on' : ''}
              onClick={() => { setMode('score'); setLockedIdx(null); setHoverIdx(null) }}
            >
              Score
            </button>
          </div>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="tl-svg-pro"
        role="img"
        aria-label="Interactive game momentum and scoring wave chart"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="tl-wave-away" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={awayColor} stopOpacity=".46" />
            <stop offset="100%" stopColor={awayColor} stopOpacity=".04" />
          </linearGradient>
          <linearGradient id="tl-wave-home" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={homeColor} stopOpacity=".46" />
            <stop offset="100%" stopColor={homeColor} stopOpacity=".04" />
          </linearGradient>
          <clipPath id="tl-clip-top">
            <rect x={padL - 4} y={0} width={plotW + 8} height={midY} />
          </clipPath>
          <clipPath id="tl-clip-bot">
            <rect x={padL - 4} y={midY} width={plotW + 8} height={H - midY} />
          </clipPath>
        </defs>

        {/* Quarter shading bands */}
        {quarters.map((q, i) => (
          <g key={q.label}>
            {i % 2 === 1 && (
              <rect
                x={xOf(q.start)}
                y={padT}
                width={xOf(q.start + q.len) - xOf(q.start)}
                height={plotH}
                fill="#ffffff"
                fillOpacity=".022"
              />
            )}
            <line
              x1={xOf(q.start)}
              y1={padT}
              x2={xOf(q.start)}
              y2={padT + plotH}
              stroke={q.label === 'Q3' ? '#ffffff30' : '#262a31'}
              strokeDasharray={q.label === 'Q3' ? '4 3' : '2 4'}
            />
            <text
              x={(xOf(q.start) + xOf(q.start + q.len)) / 2}
              y={H - 9}
              textAnchor="middle"
              fill="#8b919b"
              fontSize="11"
              fontWeight="700"
            >
              {q.label}
            </text>
          </g>
        ))}

        <text x={xOf(30)} y={padT - 8} textAnchor="middle" fill="#6f7784" fontSize="9.5" fontWeight="700" letterSpacing="1">
          HALF
        </text>

        {mode === 'momentum' ? (
          <>
            {/* Horizontal reference grid (75% / 50% EVEN / 25%) */}
            <line x1={padL} y1={yPct(75)} x2={W - padR} y2={yPct(75)} stroke="#232730" strokeWidth="1" />
            <line x1={padL} y1={yPct(25)} x2={W - padR} y2={yPct(25)} stroke="#232730" strokeWidth="1" />
            <line x1={padL} y1={midY} x2={W - padR} y2={midY} stroke="#ffffff3a" strokeWidth="1.3" strokeDasharray="4 4" />

            {/* Left axis team labels */}
            <text x={padL - 8} y={padT + 10} textAnchor="end" fill={awayColor} fontSize="11" fontWeight="900">
              {away.team.abbr}
            </text>
            <text x={padL - 8} y={yPct(75) + 3.5} textAnchor="end" fill="#6f7784" fontSize="9.5" fontWeight="600">
              75%
            </text>
            <text x={padL - 8} y={midY + 3.5} textAnchor="end" fill="#9aa2b0" fontSize="9.5" fontWeight="800">
              50%
            </text>
            <text x={padL - 8} y={yPct(25) + 3.5} textAnchor="end" fill="#6f7784" fontSize="9.5" fontWeight="600">
              75%
            </text>
            <text x={padL - 8} y={padT + plotH - 2} textAnchor="end" fill={homeColor} fontSize="11" fontWeight="900">
              {home.team.abbr}
            </text>

            {/* Dual-clipped team gradient wave fills */}
            <path d={waveArea} fill="url(#tl-wave-away)" clipPath="url(#tl-clip-top)" />
            <path d={waveArea} fill="url(#tl-wave-home)" clipPath="url(#tl-clip-bot)" />

            {/* Active vertical crosshair */}
            <line
              x1={selX}
              y1={padT}
              x2={selX}
              y2={padT + plotH}
              stroke={selColor}
              strokeOpacity=".6"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />

            {/* Dual-clipped smooth up-and-down wave stroke */}
            <path d={wavePath} fill="none" stroke={awayColor} strokeWidth="3.2" strokeLinecap="round" clipPath="url(#tl-clip-top)" />
            <path d={wavePath} fill="none" stroke={homeColor} strokeWidth="3.2" strokeLinecap="round" clipPath="url(#tl-clip-bot)" />

            {/* End-of-wave team pill */}
            <g transform={`translate(${endX + 8}, ${Math.max(padT + 10, Math.min(padT + plotH - 10, yPct(finalPct)))})`}>
              <rect x="0" y="-11" width="42" height="22" rx="11" fill={finalPct >= 50 ? awayColor : homeColor} />
              <text x="21" y="4" textAnchor="middle" fill="#071014" fontSize="10.5" fontWeight="900">
                {finalPct >= 50 ? away.team.abbr : home.team.abbr}
              </text>
            </g>

            {/* Interactive scoring + turnover nodes along the wave */}
            {nodes.map((item, idx) => {
              const cx = xOf(item.t)
              const cy = yPct(item.awayPct)
              const fill = item.awayPct >= 50 ? awayColor : homeColor
              const isSelected = idx === safeIdx
              const isTurnover = item.kind === 'turnover'
              return (
                <g
                  key={item.id}
                  className="tl-node"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setLockedIdx(idx)}
                >
                  <circle cx={cx} cy={cy} r="14" fill="transparent" />
                  {isSelected && <circle cx={cx} cy={cy} r="10.5" fill={fill} fillOpacity=".28" />}
                  {isTurnover ? (
                    <rect
                      x={cx - (isSelected ? 5 : 3.8)}
                      y={cy - (isSelected ? 5 : 3.8)}
                      width={isSelected ? 10 : 7.6}
                      height={isSelected ? 10 : 7.6}
                      rx="1.5"
                      transform={`rotate(45 ${cx} ${cy})`}
                      fill="#ff5c5e"
                      stroke="#0e1013"
                      strokeWidth="1.6"
                    />
                  ) : (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6 : 4.2}
                      fill={fill}
                      stroke="#0e1013"
                      strokeWidth="1.8"
                    />
                  )}
                </g>
              )
            })}
          </>
        ) : (
          <>
            {yScoreTicks.map((val) => (
              <g key={val}>
                <line x1={padL} y1={yPts(val)} x2={W - padR} y2={yPts(val)} stroke="#232730" strokeWidth="1" />
                <text x={padL - 9} y={yPts(val) + 3.5} textAnchor="end" fill="#777f8c" fontSize="10.5" fontWeight="600">
                  {val}
                </text>
              </g>
            ))}

            <path d={awayScorePath.area} fill="url(#tl-wave-away)" />
            <path d={homeScorePath.area} fill="url(#tl-wave-home)" />

            <line
              x1={selX}
              y1={padT}
              x2={selX}
              y2={padT + plotH}
              stroke={selColor}
              strokeOpacity=".55"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />

            <path d={awayScorePath.line} fill="none" stroke={awayColor} strokeWidth="2.8" strokeLinecap="round" />
            <path d={homeScorePath.line} fill="none" stroke={homeColor} strokeWidth="2.8" strokeLinecap="round" />

            {(() => {
              let ay = yPts(awayScorePath.lastVal)
              let hy = yPts(homeScorePath.lastVal)
              if (Math.abs(ay - hy) < 20) {
                const mid = (ay + hy) / 2
                if (awayScorePath.lastVal >= homeScorePath.lastVal) { ay = mid - 11; hy = mid + 11 }
                else { hy = mid - 11; ay = mid + 11 }
              }
              return (
                <>
                  <g transform={`translate(${endX + 8}, ${ay})`}>
                    <rect x="0" y="-10" width="38" height="20" rx="10" fill={awayColor} />
                    <text x="19" y="4" textAnchor="middle" fill="#071014" fontSize="11" fontWeight="900">{awayScorePath.lastVal}</text>
                  </g>
                  <g transform={`translate(${endX + 8}, ${hy})`}>
                    <rect x="0" y="-10" width="38" height="20" rx="10" fill={homeColor} />
                    <text x="19" y="4" textAnchor="middle" fill="#071014" fontSize="11" fontWeight="900">{homeScorePath.lastVal}</text>
                  </g>
                </>
              )
            })()}

            {scoreNodes.map((item, idx) => {
              const cx = xOf(item.t)
              const cy = yPts(item.isAway ? item.away : item.home)
              const fill = item.isAway ? awayColor : homeColor
              const isSelected = idx === safeIdx
              return (
                <g
                  key={item.id}
                  className="tl-node"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setLockedIdx(idx)}
                >
                  <circle cx={cx} cy={cy} r="13" fill="transparent" />
                  {isSelected && <circle cx={cx} cy={cy} r="9.5" fill={fill} fillOpacity=".26" />}
                  <circle cx={cx} cy={cy} r={isSelected ? 5.6 : 4} fill={fill} stroke="#0e1013" strokeWidth="1.8" />
                </g>
              )
            })}
          </>
        )}
      </svg>

      {/* Play Spotlight Card */}
      <div className="tl-spotlight" style={{ borderLeftColor: selected.kind === 'turnover' ? '#ff5c5e' : selColor }}>
        <img src={selected.teamLogo} alt={selected.teamAbbr} width={30} height={30} />
        <div className="tl-spot-body">
          <div className="tl-spot-top">
            <span className="tl-spot-type" style={{ color: selected.kind === 'turnover' ? '#ff6b6d' : selColor }}>
              {selected.type}
            </span>
            {selected.kind === 'turnover' ? (
              <span className="tl-delta tl-delta-to">TURNOVER</span>
            ) : selected.delta > 0 && (
              <span className="tl-delta" style={{ background: `${selColor}26`, color: selColor, borderColor: `${selColor}66` }}>
                +{selected.delta}
              </span>
            )}
            <small>Q{selected.period} · {selected.clock}</small>
            <span className="tl-spot-score num">
              {away.team.abbr} {selected.away} – {selected.home} {home.team.abbr}
              <small> · {selMargin} · {selFavAbbr} {selFavPct}%</small>
            </span>
          </div>
          <p className="tl-spot-text">{selected.text}</p>
        </div>

        <div className="tl-stepper">
          <button type="button" aria-label="Previous play" disabled={safeIdx <= 0} onClick={() => stepPlay(-1)}>
            ‹
          </button>
          <span className="num">{safeIdx + 1}/{activeList.length}</span>
          <button type="button" aria-label="Next play" disabled={safeIdx >= activeList.length - 1} onClick={() => stepPlay(1)}>
            ›
          </button>
        </div>
      </div>
    </section>
  )
}
