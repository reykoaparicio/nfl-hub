import type { WeekRef } from '../../api'
import { useLeague } from '../../lib/league'

interface Props {
  weeks: WeekRef[]
  index: number
  onSelect: (w: WeekRef) => void
  canReset?: boolean
  onReset?: () => void
  summary?: string
}

export default function WeekPicker({ weeks, index, onSelect, canReset, onReset, summary }: Props) {
  const { isCfb } = useLeague()
  if (weeks.length === 0) return null
  const safeIdx = index >= 0 && index < weeks.length ? index : 0
  const step = (d: number) => weeks[safeIdx + d] && onSelect(weeks[safeIdx + d])
  return (
    <div className="weekbar-wrap">
      <div className="weekbar">
        <button type="button" onClick={() => step(-1)} disabled={safeIdx <= 0} aria-label="Previous week">‹</button>
        <select value={safeIdx} onChange={(e) => onSelect(weeks[Number(e.target.value)])} aria-label="Select week">
          {weeks.map((w, i) => <option key={`${w.seasonType}-${w.week}`} value={i}>{w.label}</option>)}
        </select>
        <button type="button" onClick={() => step(1)} disabled={safeIdx >= weeks.length - 1} aria-label="Next week">›</button>
        {canReset && onReset && (
          <button type="button" className="week-reset" onClick={onReset} title={isCfb ? 'Return to current CFB week' : 'Return to current NFL week'}>
            Current week
          </button>
        )}
      </div>
      {summary && <div className="slate-summary">{summary}</div>}
    </div>
  )
}
