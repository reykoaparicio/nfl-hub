import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useScoreboard } from './useScoreboard'

export default function LiveTicker() {
  const [hidden, setHidden] = useState(false)
  const board = useScoreboard()
  const live = (board.data?.games ?? []).filter((g) => g.state === 'in')

  if (hidden || live.length === 0) return null

  return (
    <div className="live-ticker" role="region" aria-label="Live games">
      <span className="lt-badge">
        <span className="live-dot" />
        LIVE ({live.length})
      </span>
      <div className="lt-track">
        {live.map((g) => {
          const rz = Boolean(g.situation?.redZone)
          return (
            <Link key={g.id} to={`/game/${g.id}`} className={`lt-chip ${rz ? 'rz' : ''}`}>
              <span className="lt-side">
                <img src={g.away.team.logo} alt="" width={16} height={16} />
                <b>{g.away.team.abbr}</b>
                <span className="num">{g.away.score ?? 0}</span>
              </span>
              <span className="lt-sep">–</span>
              <span className="lt-side">
                <span className="num">{g.home.score ?? 0}</span>
                <b>{g.home.team.abbr}</b>
                <img src={g.home.team.logo} alt="" width={16} height={16} />
              </span>
              <span className="lt-clk">{g.statusText}</span>
              {rz && <span className="lt-rz">RZ</span>}
            </Link>
          )
        })}
      </div>
      <button
        type="button"
        className="lt-close"
        aria-label="Hide live ticker"
        onClick={() => setHidden(true)}
      >
        ×
      </button>
    </div>
  )
}
