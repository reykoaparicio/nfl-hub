import type { Game } from '../../api'
import { readableColor } from '../../lib/color'

/**
 * Parses yard position (0..100 from left goal line to right goal line) from situation.
 * Away drives left -> right; Home drives right -> left.
 */
function resolveBallYard(game: Game): { ballX: number; firstDownX: number | null; dir: 1 | -1; possSide: Game['away'] } | null {
  const sit = game.situation
  if (!sit) return null
  const isHome = sit.possessionTeamId === game.home.team.id
  const possSide = isHome ? game.home : game.away
  const dir: 1 | -1 = isHome ? -1 : 1

  let yte = sit.yardsToEndzone
  if (yte == null) {
    // Best-effort fallback parsing "at KC 34" or "KC 34"
    const m = /\b([A-Z]{2,4})\s+(\d{1,2})\b/.exec(`${sit.spotText ?? ''} ${sit.downDistance}`)
    if (m) {
      const sideAbbr = m[1]
      const yd = Number(m[2])
      if (yd >= 0 && yd <= 50) {
        const onOwnSide = sideAbbr === possSide.team.abbr
        yte = onOwnSide ? 100 - yd : yd
      }
    }
  }
  if (yte == null) return null

  const clampedYte = Math.max(1, Math.min(99, yte))
  // Away drives left -> right (toward x=100), so x = 100 - yte. Home drives right -> left (toward x=0), so x = yte.
  const ballX = dir === 1 ? 100 - clampedYte : clampedYte
  const dist = sit.distance
  const firstDownX =
    dist != null && dist > 0
      ? Math.max(0, Math.min(100, ballX + dir * dist))
      : null

  return { ballX, firstDownX, dir, possSide }
}

export default function FieldVisualizer({ game }: { game: Game }) {
  if (game.state !== 'in' || !game.situation) return null
  const info = resolveBallYard(game)
  const sit = game.situation
  const awayColor = readableColor(game.away.team.color)
  const homeColor = readableColor(game.home.team.color)

  // Field coordinates inside viewBox 0..640 x 0..104:
  // Left endzone: 0..60, Playing field (100 yds): 60..580 (5.2px per yard), Right endzone: 580..640
  const toX = (yd: number) => 60 + yd * 5.2

  return (
    <div className={`field-wrap ${sit.redZone ? 'rz' : ''}`}>
      <div className="field-meta">
        {info && (
          <span className="field-poss">
            <img src={info.possSide.team.logo} alt="" width={18} height={18} />
            <b>{info.possSide.team.abbr}</b>
            <span className="field-arrow" aria-hidden="true">{info.dir === 1 ? '→' : '←'}</span>
          </span>
        )}
        <span className="field-dd">{sit.downDistance || 'Live drive'}</span>
        {sit.redZone && <span className="field-rz-pill">RED ZONE</span>}
      </div>

      {info && (
        <svg viewBox="0 0 640 104" className="field-svg" role="img" aria-label={`Field position: ${sit.downDistance}`}>
          {/* turf */}
          <rect x="60" y="6" width="520" height="92" fill="#133322" />
          {/* subtle alternating 10-yard stripes */}
          {[0, 20, 40, 60, 80].map((yd) => (
            <rect key={yd} x={toX(yd)} y="6" width="52" height="92" fill="#173c28" />
          ))}

          {/* red zone tint when active */}
          {sit.redZone && (
            <rect
              x={info.dir === 1 ? toX(80) : toX(0)}
              y="6"
              width="104"
              height="92"
              fill="#ff4d4f"
              opacity=".2"
            />
          )}

          {/* end zones */}
          <rect x="4" y="6" width="56" height="92" rx="6" fill={awayColor} opacity=".34" />
          <rect x="580" y="6" width="56" height="92" rx="6" fill={homeColor} opacity=".34" />
          <text x="32" y="56" textAnchor="middle" fill="#eef0f3" fontSize="13" fontWeight="800" opacity=".85">
            {game.away.team.abbr}
          </text>
          <text x="608" y="56" textAnchor="middle" fill="#eef0f3" fontSize="13" fontWeight="800" opacity=".85">
            {game.home.team.abbr}
          </text>

          {/* yard lines & numbers */}
          {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((yd) => {
            const x = toX(yd)
            const label = yd === 0 || yd === 100 ? '' : String(yd <= 50 ? yd : 100 - yd)
            return (
              <g key={yd}>
                <line x1={x} y1="6" x2={x} y2="98" stroke="#ffffff" strokeOpacity={yd === 0 || yd === 100 || yd === 50 ? '.42' : '.16'} strokeWidth={yd === 50 ? '1.8' : '1'} />
                {label && (
                  <text x={x} y="90" textAnchor="middle" fill="#ffffff" fillOpacity=".35" fontSize="9" fontWeight="700">
                    {label}
                  </text>
                )}
              </g>
            )
          })}

          {/* field border */}
          <rect x="4" y="6" width="632" height="92" rx="6" fill="none" stroke="#ffffff33" strokeWidth="1.5" />

          {/* yellow 1st-down line */}
          {info.firstDownX != null && (
            <line
              x1={toX(info.firstDownX)}
              y1="7"
              x2={toX(info.firstDownX)}
              y2="97"
              stroke="#f5c542"
              strokeWidth="2.6"
            />
          )}

          {/* line of scrimmage */}
          <line
            x1={toX(info.ballX)}
            y1="7"
            x2={toX(info.ballX)}
            y2="97"
            stroke="#5ab0ff"
            strokeWidth="2.4"
          />

          {/* football marker */}
          <g transform={`translate(${toX(info.ballX)}, 50)`}>
            <ellipse cx="0" cy="0" rx="9" ry="5.5" fill="#9c5525" stroke="#fff" strokeWidth="1.5" />
            <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="#fff" strokeWidth="1.2" />
          </g>
        </svg>
      )}
    </div>
  )
}
