import { Link } from 'react-router-dom'
import type { TeamProfile } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useFollowedTeams } from '../../lib/follow'
import { useUserPrefs } from '../../lib/userPrefs'
import { useAuth } from '../auth/authContext'
import { getClinchInfo } from '../standings/clincher'

export default function TeamHeader({ p, coach }: { p: TeamProfile; coach?: string }) {
  const { isFollowing, toggle } = useFollowedTeams()
  const { user, openAuth } = useAuth()
  const { prefs, setFavoriteTeam } = useUserPrefs(user?.uid)
  const following = isFollowing(p.team.id)
  const isFav = prefs.favoriteTeamId === p.team.id
  const info = useTeamDirectory().dir.get(p.team.id)
  const row = info?.row
  const clinch = row ? getClinchInfo(row.clincher) : null
  const color = readableColor(p.team.color)

  return (
    <div
      className="card team-head"
      style={{
        borderColor: `${color}55`,
        background: `linear-gradient(120deg, ${color}40, var(--card) 60%)`,
      }}
    >
      <img src={p.team.logo} alt="" width={84} height={84} />
      <div className="th-main">
        <div className="th-title-row">
          <h1>{p.team.name}</h1>
          {row?.seed && info && <span className="squad-seed">#{row.seed} {info.conf}</span>}
          {clinch && <span className={`clinch-badge clinch-${clinch.tone}`}>{clinch.short}</span>}
        </div>
        <div className="th-sub">
          <b>{p.record}</b>
          {p.standingSummary && <span>{p.standingSummary}</span>}
        </div>
        <small>
          {[row?.home && `Home ${row.home}`, row?.road && `Road ${row.road}`, p.venue, coach && `HC ${coach}`]
            .filter(Boolean).join(' · ')}
        </small>
      </div>
      <div className="th-actions">
        <Link to={`/compare?mode=teams&ta=${p.team.id}`} className="prof-outline-btn">⇄ Compare</Link>
        <button
          type="button"
          className={`prof-outline-btn ${isFav ? 'th-squad-on' : ''}`}
          aria-pressed={isFav}
          title={
            !user
              ? 'Sign in or create an account to set your Favorite Team'
              : isFav
                ? 'Remove as My Squad'
                : 'Set as My Squad on Scores page'
          }
          onClick={() => {
            if (!user) {
              openAuth('signup')
              return
            }
            setFavoriteTeam(isFav ? null : p.team.id)
          }}
        >
          {isFav ? '✓ My Squad' : 'Set My Squad'}
        </button>
        <button
          type="button"
          className={`follow ${following ? 'on' : ''}`}
          aria-pressed={following}
          onClick={() => toggle(p.team.id)}
        >
          {following ? '★ Following' : '☆ Follow'}
        </button>
      </div>
    </div>
  )
}
