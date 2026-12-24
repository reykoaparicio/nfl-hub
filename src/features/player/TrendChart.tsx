import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { GameLog, GameLogRow } from '../../api'
import { FANTASY_LABELS, fantasyFromLogRow, hasFantasyLog, useFantasyFormat } from '../../lib/fantasy'

interface MetricSeries {
  id: string
  label: string
  short: string
  decimals: number
  points: { game: GameLogRow; value: number }[]
}

const METRIC_PRIORITY: { key: string; label: string; short: string; decimals?: number }[] = [
  { key: 'passingYards', label: 'Pass Yards', short: 'PASS YDS' },
  { key: 'rushingYards', label: 'Rush Yards', short: 'RUSH YDS' },
  { key: 'receivingYards', label: 'Rec Yards', short: 'REC YDS' },
  { key: 'receptions', label: 'Receptions', short: 'REC' },
  { key: 'passingTouchdowns', label: 'Pass TDs', short: 'PASS TD' },
  { key: 'rushingTouchdowns', label: 'Rush TDs', short: 'RUSH TD' },
  { key: 'receivingTouchdowns', label: 'Rec TDs', short: 'REC TD' },
  { key: 'totalTackles', label: 'Tackles', short: 'TKL' },
  { key: 'sacks', label: 'Sacks', short: 'SCK', decimals: 1 },
  { key: 'interceptions', label: 'INTs', short: 'INT' },
]

function parseNum(raw?: string): number | null {
  if (!raw) return null
  const n = parseFloat(raw.replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

export default function TrendChart({ log, color }: { log: GameLog; color: string }) {
  const { format } = useFantasyFormat()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const seriesList = useMemo<MetricSeries[]>(() => {
    if (log.games.length < 2) return []
    const chrono = [...log.games].sort((a, b) => a.week - b.week)
    const out: MetricSeries[] = []

    if (hasFantasyLog(log.names)) {
      const pts = chrono
        .map((g) => ({ game: g, value: fantasyFromLogRow(log.names, g.stats, format) ?? 0 }))
      if (pts.some((p) => p.value > 0)) {
        out.push({
          id: 'fantasy',
          label: `Fantasy (${FANTASY_LABELS[format]})`,
          short: 'FPTS',
          decimals: 1,
          points: pts,
        })
      }
    }

    for (const m of METRIC_PRIORITY) {
      const colIdx = log.names.indexOf(m.key)
      if (colIdx < 0) continue
      const pts = chrono.map((g) => ({ game: g, value: parseNum(g.stats[colIdx]) ?? 0 }))
      if (pts.some((p) => p.value > 0)) {
        out.push({
          id: m.key,
          label: m.label,
          short: m.short,
          decimals: m.decimals ?? 0,
          points: pts,
        })
      }
      if (out.length >= 4) break
    }
    return out
  }, [log, format])

  if (seriesList.length === 0) return null

  const active = seriesList.find((s) => s.id === selectedId) ?? seriesList[0]
  const pts = active.points
  const vals = pts.map((p) => p.value)
  const maxVal = Math.max(...vals, 1)
  const avgVal = vals.reduce((a, b) => a + b, 0) / vals.length
  const peakIdx = vals.reduce((best, v, i) => (v > vals[best] ? i : best), 0)
  const focusIdx = hoverIdx != null && hoverIdx < pts.length ? hoverIdx : peakIdx
  const focus = pts[focusIdx]

  const fmt = (v: number) => (active.decimals > 0 ? v.toFixed(active.decimals) : Math.round(v).toLocaleString())

  // SVG geometry
  const W = 680
  const H = 190
  const padL = 36
  const padR = 16
  const padT = 22
  const padB = 28
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const ceilY = maxVal * 1.12

  const xOf = (i: number) => (pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW)
  const yOf = (v: number) => padT + plotH - (Math.max(0, v) / ceilY) * plotH
  const avgY = yOf(avgVal)

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(p.value).toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${xOf(pts.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xOf(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
  const gradId = `ptrend-${active.id}`

  return (
    <section className="card pt-card" aria-label="Weekly performance trend">
      <div className="pt-head">
        <div>
          <span className="pv-eyebrow">WEEK-BY-WEEK TREND</span>
          <h3>{active.label} Progression</h3>
        </div>
        <div className="pt-pills" role="tablist" aria-label="Trend metric">
          {seriesList.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === active.id}
              className={`pt-pill ${s.id === active.id ? 'on' : ''}`}
              onClick={() => { setSelectedId(s.id); setHoverIdx(null) }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Focus Callout */}
      <div className="pt-spot">
        <Link to={`/game/${focus.game.eventId}`} className="pt-spot-game">
          <span className="pt-spot-wk num">WK {focus.game.week}</span>
          {focus.game.opp.logo && <img src={focus.game.opp.logo} alt="" width={18} height={18} />}
          <b>{focus.game.atVs} {focus.game.opp.abbr}</b>
          <span className={`wl wl-${focus.game.result || 'none'}`}>{focus.game.result || '–'}</span>
          <small className="num">{focus.game.score}</small>
        </Link>
        <div className="pt-spot-stats">
          <span className="pt-spot-val num" style={{ color }}>
            {fmt(focus.value)} <small>{active.short}</small>
          </span>
          <span className="pt-spot-avg num">Avg: <b>{fmt(avgVal)}</b></span>
          {focusIdx === peakIdx && <span className="pt-peak-tag">★ Season High</span>}
        </div>
      </div>

      {/* SVG Trend Line + Area + Season Average Line */}
      <svg viewBox={`0 0 ${W} ${H}`} className="pt-svg" onMouseLeave={() => setHoverIdx(null)}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((frac) => {
          const v = ceilY * frac
          const y = yOf(v)
          return (
            <g key={frac}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#ffffff12" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#7c8492" fontSize="10" fontWeight="600">
                {fmt(v)}
              </text>
            </g>
          )
        })}

        {/* Season Average dashed line */}
        <line x1={padL} x2={W - padR} y1={avgY} y2={avgY} stroke="#f5c54299" strokeWidth="1.2" strokeDasharray="5 5" />
        <text x={W - padR - 2} y={avgY - 5} textAnchor="end" fill="#f5c542" fontSize="9.5" fontWeight="700">
          AVG {fmt(avgVal)}
        </text>

        {/* Area & Line */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {/* Data points + Week labels */}
        {pts.map((p, i) => {
          const cx = xOf(i)
          const cy = yOf(p.value)
          const isFocus = i === focusIdx
          const isPeak = i === peakIdx
          return (
            <g
              key={p.game.eventId || i}
              className="pt-node"
              onMouseEnter={() => setHoverIdx(i)}
              onClick={() => setHoverIdx(i)}
            >
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
              {isFocus && <circle cx={cx} cy={cy} r={8.5} fill={color} fillOpacity="0.22" />}
              <circle
                cx={cx}
                cy={cy}
                r={isFocus ? 5 : isPeak ? 4.5 : 3.2}
                fill={isPeak ? '#f5c542' : color}
                stroke="#0e1013"
                strokeWidth="1.8"
              />
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                fill={isFocus ? '#eef0f3' : '#7c8492'}
                fontSize="10"
                fontWeight={isFocus ? '800' : '600'}
              >
                W{p.game.week}
              </text>
            </g>
          )
        })}
      </svg>
    </section>
  )
}
