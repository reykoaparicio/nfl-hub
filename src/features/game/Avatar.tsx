import { useState } from 'react'
import { readableColor, tint } from '../../lib/color'

interface Props { name: string; jersey: string; headshot?: string; teamColor: string }

const initials = (name: string) => name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('')

/** Circular headshot on a team-tinted ring; falls back to the jersey number (or initials) if the image fails. */
export default function Avatar({ name, jersey, headshot, teamColor }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const style = { background: tint(teamColor, 0.28), borderColor: readableColor(teamColor) }
  const showImg = Boolean(headshot && failedUrl !== headshot)
  return (
    <span className="avatar" style={style}>
      {showImg
        ? <img src={headshot} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedUrl(headshot ?? null)} />
        : <span className="fallback">{jersey || initials(name)}</span>}
    </span>
  )
}
