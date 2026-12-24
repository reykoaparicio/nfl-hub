import type { Difficulty } from './gameData'

export interface DifficultyOption {
  id: Difficulty
  label: string
  sub: string
  headline: string
  bullets: string[]
}

function TierEmblem({ id }: { id: Difficulty }) {
  if (id === 'easy') {
    return (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M20 4L33 9.5V20.5C33 28.5 27.5 34.4 20 37C12.5 34.4 7 28.5 7 20.5V9.5L20 4Z" fill="#123d2b" stroke="#2ee59d" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="20,12 22.4,17.2 28,17.9 23.9,21.8 24.9,27.3 20,24.6 15.1,27.3 16.1,21.8 12,17.9 17.6,17.2" fill="#2ee59d" />
      </svg>
    )
  }
  if (id === 'medium') {
    return (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M20 4L33 9.5V20.5C33 28.5 27.5 34.4 20 37C12.5 34.4 7 28.5 7 20.5V9.5L20 4Z" fill="#3b2f12" stroke="#f5c542" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="15.5,14 17.2,17.6 21.1,18.1 18.2,20.8 18.9,24.7 15.5,22.8 12.1,24.7 12.8,20.8 9.9,18.1 13.8,17.6" fill="#f5c542" />
        <polygon points="24.5,14 26.2,17.6 30.1,18.1 27.2,20.8 27.9,24.7 24.5,22.8 21.1,24.7 21.8,20.8 18.9,18.1 22.8,17.6" fill="#f5c542" />
      </svg>
    )
  }
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M20 4L33 9.5V20.5C33 28.5 27.5 34.4 20 37C12.5 34.4 7 28.5 7 20.5V9.5L20 4Z" fill="#3b191c" stroke="#ff5c5e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 25L14.5 14.5L20 19L25.5 14.5L28 25H12Z" fill="#ff6b6d" stroke="#ffd2d3" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="13" y="26.5" width="14" height="2.6" rx="1.3" fill="#ff9a9c" />
    </svg>
  )
}

export default function DifficultySelector({
  title,
  subtitle,
  options,
  onSelect,
}: {
  title: string
  subtitle: string
  options: DifficultyOption[]
  onSelect: (d: Difficulty) => void
}) {
  return (
    <div className="card diff-gate">
      <div className="diff-head">
        <span className="games-eyebrow">CHOOSE YOUR DIFFICULTY</span>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      <div className="diff-cards">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={`diff-card diff-${opt.id}`}
            onClick={() => onSelect(opt.id)}
          >
            <div className="diff-top-bar" aria-hidden="true" />
            <div className="diff-hero">
              <div className={`diff-emblem diff-${opt.id}`}>
                <TierEmblem id={opt.id} />
              </div>
              <div className="diff-titles">
                <span className="diff-sub">{opt.sub}</span>
                <h3>{opt.label}</h3>
              </div>
            </div>

            <div className="diff-callout">{opt.headline}</div>

            <ul className="diff-bullets">
              {opt.bullets.map((b) => (
                <li key={b}>
                  <span className="diff-chk" aria-hidden="true">✓</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <span className="diff-go">Play {opt.label} →</span>
          </button>
        ))}
      </div>
    </div>
  )
}
