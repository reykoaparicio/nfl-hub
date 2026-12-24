import { useEffect, useRef } from 'react'
import type { Filters } from '../../lib/filters'
import { useLeague } from '../../lib/league'
import NetworkBadge from './NetworkBadge'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  liveCount: number
  networks: string[]
  demoLive: boolean
  onToggleDemoLive: () => void
}

export default function ControlsBar({
  filters,
  onChange,
  liveCount,
  networks,
  demoLive,
  onToggleDemoLive,
}: Props) {
  const { isCfb } = useLeague()
  const menuRef = useRef<HTMLDetailsElement>(null)
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  const pick = (network: string | null) => {
    menuRef.current?.removeAttribute('open')
    set({ network })
  }

  useEffect(() => {
    const close = () => menuRef.current?.removeAttribute('open')
    const onDown = (e: MouseEvent) => {
      if (menuRef.current?.open && !menuRef.current.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuRef.current?.open) close()
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className="controls" role="toolbar" aria-label="Game filters">
      <button
        type="button"
        className={`pill live-pill ${filters.live ? 'on' : ''}`}
        aria-pressed={filters.live}
        onClick={() => set({ live: !filters.live })}
      >
        {liveCount > 0 && <span className="live-dot" />}Live{liveCount > 0 && ` (${liveCount})`}
      </button>

      {liveCount === 0 && (
        <button
          type="button"
          className={`pill demo-pill ${demoLive ? 'on' : ''}`}
          aria-pressed={demoLive}
          title="Preview how a live Red Zone game looks on Sunday"
          onClick={onToggleDemoLive}
        >
          <span className="live-dot green" />
          {demoLive ? 'Live preview on' : 'Preview live'}
        </button>
      )}

      <details className="menu" ref={menuRef}>
        <summary className={`pill ${filters.network ? 'on' : ''}`}>
          {filters.network ?? 'On TV / Streaming'} ▾
        </summary>
        <div className="menu-pop">
          <button type="button" onClick={() => pick(null)}>All networks</button>
          {networks.map((n) => (
            <button type="button" key={n} onClick={() => pick(n)}><NetworkBadge name={n} full /></button>
          ))}
        </div>
      </details>

      <div className="seg" role="group" aria-label="Group games">
        <button type="button" className={filters.group === 'time' ? 'on' : ''} onClick={() => set({ group: 'time' })}>By time</button>
        <button type="button" className={filters.group === 'division' ? 'on' : ''} onClick={() => set({ group: 'division' })}>
          {isCfb ? 'By conference' : 'By division'}
        </button>
      </div>
    </div>
  )
}
