import { Link } from 'react-router-dom'
import type { PlayerProfile } from '../../api'
import { readableColor } from '../../lib/color'
import Avatar from '../game/Avatar'

export default function PlayerHeader({ p }: { p: PlayerProfile }) {
  const color = readableColor(p.team?.color ?? '#555')
  const alt = p.team?.altColor ? readableColor(p.team.altColor) : color
  const measurables = [p.height, p.weight].filter(Boolean).join(' · ')
  const pills = [
    measurables && { label: measurables },
    p.age != null && { label: `Age ${p.age}` },
    p.experience && { label: p.experience },
    p.college && { label: p.college },
  ].filter((x): x is { label: string } => Boolean(x))

  const isActive = !p.status || p.status === 'Active'

  return (
    <div
      className="card team-head player-head"
      style={{
        background: `radial-gradient(circle at 88% 22%, ${alt}30, transparent 52%), linear-gradient(120deg, ${color}44 0%, color-mix(in srgb, ${color} 14%, var(--card)) 48%, var(--card) 100%)`,
      }}
    >
      {p.jersey && <span className="jersey-wm" aria-hidden="true">#{p.jersey}</span>}

      <div className="big-avatar ph-fg">
        <Avatar name={p.name} jersey={p.jersey} headshot={p.headshot} teamColor={color} />
      </div>

      <div className="th-main ph-fg">
        <div className="ph-top">
          <h1>{p.name}</h1>
          {p.status && (
            <span className={`ph-status ${isActive ? 'active' : 'warn'}`}>
              <span className="ph-status-dot" />
              {p.status}
            </span>
          )}
        </div>

        <div className="th-sub ph-sub">
          <b>{[p.jersey && `#${p.jersey}`, p.positionName || p.position].filter(Boolean).join(' · ')}</b>
          {p.team && (
            <Link to={`/team/${p.team.id}`} className="ph-team-pill">
              {p.team.logo && <img src={p.team.logo} alt="" width={18} height={18} />}
              <span>{p.team.name}</span>
            </Link>
          )}
        </div>

        {pills.length > 0 && (
          <div className="ph-pills">
            {pills.map((item) => (
              <span className="ph-pill" key={item.label}>{item.label}</span>
            ))}
          </div>
        )}
      </div>

      <Link to={`/compare?a=${p.id}`} className="prof-outline-btn ph-fg ph-compare-btn">
        ⇄ Compare
      </Link>
    </div>
  )
}
