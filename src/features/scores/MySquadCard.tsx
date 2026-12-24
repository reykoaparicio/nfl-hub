import { Link } from 'react-router-dom'
import type { Game } from '../../api'
import type { TeamInfo } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { kickoffLocal } from '../../lib/format'
import { getClinchInfo } from '../standings/clincher'

function countdownLabel(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now()
  if (!Number.isFinite(diff) || diff <= 0) return 'Kickoff soon'
  const hrs = Math.floor(diff / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24)
    return `In ${days}d ${hrs % 24}h`
  }
  if (hrs >= 1) return `In ${hrs}h ${mins}m`
  return `In ${Math.max(1, mins)}m`
}

export default function MySquadCard({ info, games }: { info: TeamInfo; games: Game[] }) {
  const { team, row, conf } = info
  const color = readableColor(team.color)
  const clinch = getClinchInfo(row.clincher)

  const game = games.find((g) => g.home.team.id === team.id || g.away.team.id === team.id)
  const us = game ? (game.home.team.id === team.id ? game.home : game.away) : null
  const opp = game ? (game.home.team.id === team.id ? game.away : game.home) : null
  const isHome = game ? game.home.team.id === team.id : false

  return (
    <div
      className="card squad-card"
      style={{
        borderColor: `${color}66`,
        background: `linear-gradient(115deg, ${color}30, var(--card) 56%)`,
      }}
    >
      <div className="squad-left">
        <img src={team.logo} alt={team.name} width={44} height={44} />
        <div>
          <div className="squad-eyebrow">
            <span>MY SQUAD</span>
            {row.seed && <span className="squad-seed">#{row.seed} {conf}</span>}
            {clinch && <span className={`clinch-badge clinch-${clinch.tone}`}>{clinch.short}</span>}
          </div>
          <Link to={`/team/${team.id}`} className="squad-name">{team.name}</Link>
          <small>
            {row.wins}-{row.losses}{row.ties ? `-${row.ties}` : ''} · {info.division}
            {row.streak && ` · ${row.streak}`}
          </small>
        </div>
      </div>

      <div className="squad-right">
        {game && us && opp ? (
          <Link to={`/game/${game.id}`} className="squad-match">
            <div className="squad-opp">
              <span className="squad-at">{isHome ? 'vs' : '@'}</span>
              <img src={opp.team.logo} alt="" width={20} height={20} />
              <b>{opp.team.abbr}</b>
              <small>{opp.record}</small>
            </div>
            {game.state === 'pre' && (
              <div className="squad-when">
                <b>{kickoffLocal(game.date)}</b>
                <small>{countdownLabel(game.date)}{game.networks[0] ? ` · ${game.networks[0]}` : ''}</small>
              </div>
            )}
            {game.state === 'in' && (
              <div className="squad-when live">
                <b><span className="live-dot" />{us.score ?? 0}–{opp.score ?? 0}</b>
                <small>{game.statusText}</small>
              </div>
            )}
            {game.state === 'post' && (
              <div className="squad-when">
                <b className={us.winner ? 'pk-w' : opp.winner ? 'pk-l' : ''}>
                  {us.winner ? 'W' : opp.winner ? 'L' : 'T'} {us.score ?? 0}–{opp.score ?? 0}
                </b>
                <small>{game.statusText}</small>
              </div>
            )}
          </Link>
        ) : (
          <div className="squad-bye">Off / Bye this week</div>
        )}
      </div>
    </div>
  )
}
