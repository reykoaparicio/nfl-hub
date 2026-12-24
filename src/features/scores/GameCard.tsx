import { Link } from 'react-router-dom'
import type { Game, Side } from '../../api'
import { kickoffLocal } from '../../lib/format'
import { useFollowedTeams } from '../../lib/follow'
import { useGamePicks } from '../../lib/picks'
import { unlockAchievement } from '../../lib/achievements'
import { useAuth } from '../auth/authContext'
import NetworkBadge from './NetworkBadge'

const qLabel = (i: number) => (i < 4 ? `Q${i + 1}` : i === 4 ? 'OT' : `OT${i - 3}`)

function TeamRow({ side, game }: { side: Side; game: Game }) {
  const { ids: followedIds, isFollowing, toggle } = useFollowedTeams()
  const { user } = useAuth()
  const { picks, getPick, togglePick } = useGamePicks(user?.uid)
  const followed = isFollowing(side.team.id)
  const lost = game.state === 'post' && !side.winner
  const hasBall = game.situation?.possessionTeamId === side.team.id
  const pickedTeamId = getPick(game.id)
  const isPicked = pickedTeamId === side.team.id

  return (
    <div className={`team-row ${lost ? 'dim' : ''} ${isPicked && game.state === 'pre' ? 'picked-row' : ''}`}>
      <img src={side.team.logo} alt="" width={28} height={28} />
      <span className="tname">{side.team.name}</span>
      <span className="abbr">{side.team.abbr}</span>
      {hasBall && <span className="ball" title="Possession" aria-label="Has possession">🏈</span>}
      <span className="rec">{side.record}</span>
      <button
        className={`star ${followed ? 'on' : ''}`}
        aria-label={`${followed ? 'Unfollow' : 'Follow'} ${side.team.name}`}
        aria-pressed={followed}
        onClick={() => {
          if (!followed && followedIds.length + 1 >= 3) {
            unlockAchievement(user?.uid, 'follow_three')
          }
          toggle(side.team.id)
        }}
      >{followed ? '★' : '☆'}</button>

      {game.state === 'pre' && (
        <button
          type="button"
          className={`pick-btn ${isPicked ? 'on' : ''}`}
          aria-pressed={isPicked}
          aria-label={`Pick ${side.team.name} to win`}
          title={isPicked ? 'Saved locally · Locks at kickoff (click to undo)' : `Pick ${side.team.abbr} · Locks at kickoff`}
          onClick={() => {
            if (!isPicked) {
              unlockAchievement(user?.uid, 'pickem_first')
              const nextCount = Object.keys(picks).length + (pickedTeamId ? 0 : 1)
              if (nextCount >= 5) unlockAchievement(user?.uid, 'pickem_five')
            }
            togglePick(game.id, side.team.id)
          }}
        >
          {isPicked ? '✓ Picked' : 'Pick winner'}
        </button>
      )}
      {game.state === 'in' && isPicked && (
        <span className="pick-tag live" title="Locked at kickoff">🔒 PICK</span>
      )}
      {game.state === 'post' && isPicked && (
        <span
          className={`pick-tag ${side.winner ? 'hit' : 'miss'}`}
          title={side.winner ? 'Locked at kickoff · Correct pick' : 'Locked at kickoff · Missed pick'}
        >
          {side.winner ? '🔒 ✓' : '🔒 ✗'}
        </span>
      )}

      {game.state !== 'pre' && (
        <span className={`score ${side.winner ? 'win' : ''}`}>{side.score ?? ''}</span>
      )}
    </div>
  )
}

function Status({ game, isDemo }: { game: Game; isDemo?: boolean }) {
  const nets = game.networks.length > 0 ? game.networks.slice(0, 2) : ['N/A']
  return (
    <>
      {game.state === 'pre' ? (
        <b>{kickoffLocal(game.date)}</b>
      ) : game.state === 'in' ? (
        <span className="live-badge">
          <span className="live-dot green" />
          {game.statusText}
        </span>
      ) : (
        <span>{game.statusText}</span>
      )}
      <div className="net-row">
        {nets.map((n) => <NetworkBadge key={n} name={n} />)}
        {isDemo && <span className="net net-demo" title="Simulated live preview">DEMO</span>}
      </div>
    </>
  )
}

function MiniLineScore({ game }: { game: Game }) {
  const periods = Math.max(game.away.linescores.length, game.home.linescores.length)
  if (periods === 0) return null
  const cols = Array.from({ length: periods }, (_, i) => i)
  return (
    <table className="mini-ls" aria-label="Quarter-by-quarter score">
      <thead>
        <tr>
          <th />
          {cols.map((i) => <th key={i}>{qLabel(i)}</th>)}
          <th>T</th>
        </tr>
      </thead>
      <tbody>
        {[game.away, game.home].map((s) => (
          <tr key={s.team.id} className={s.winner ? 'w' : ''}>
            <td>{s.team.abbr}</td>
            {cols.map((i) => <td key={i}>{s.linescores[i] ?? '–'}</td>)}
            <td className="t">{s.score ?? '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Extra({ game }: { game: Game }) {
  const { user } = useAuth()
  const { getPick } = useGamePicks(user?.uid)
  const pickedId = getPick(game.id)
  const pickedTeam = pickedId === game.away.team.id ? game.away.team : pickedId === game.home.team.id ? game.home.team : null

  if (game.state === 'in') {
    const hasLs = game.away.linescores.length > 0 || game.home.linescores.length > 0
    return (
      <div className="extra live-ctx">
        <div className="live-ctx-row">
          <span>{game.situation?.downDistance || 'Live drive'}</span>
          {game.situation?.redZone && <em className="rz-chip">RED ZONE</em>}
        </div>
        {hasLs && (
          <div className="leaders">
            <MiniLineScore game={game} />
            <div className="card-foot">
              <span className="open-gc">Open Game Center →</span>
            </div>
          </div>
        )}
      </div>
    )
  }
  if (game.state === 'pre') {
    return (
      <div className="extra pre-extra">
        <div className="pre-odds-group" title="Pre-game betting odds (Point Spread and Over/Under total points)">
          <span className="odds-tag">ODDS</span>
          {game.odds ? (
            <>
              <span className="pre-odds-chip">
                <small>Spread</small> <b>{game.odds.details}</b>
              </span>
              {game.odds.overUnder != null && (
                <span className="pre-odds-chip" title="Over / Under total combined points">
                  <small>O/U</small> <b>{game.odds.overUnder}</b>
                </span>
              )}
            </>
          ) : (
            <span className="odds-tbd">Line TBD</span>
          )}
        </div>
        <span className={`pre-pick-cue ${pickedTeam ? 'saved' : ''}`}>
          {pickedTeam
            ? `✓ ${pickedTeam.abbr} · ${user ? 'Saved' : 'Saved locally'} · Locks at kickoff`
            : 'Locks at kickoff'}
        </span>
      </div>
    )
  }
  if (game.state === 'post' && (game.leaders.length > 0 || game.away.linescores.length > 0)) {
    return (
      <div className="extra leaders">
        <MiniLineScore game={game} />
        {game.leaders.length > 0 && (
          <div className="leader-lines">
            {game.leaders.map((l) => (
              <div key={l.label}>
                <b>{l.label}</b> {l.player} <span className="tm">({l.teamAbbr})</span> {l.line}
              </div>
            ))}
          </div>
        )}
        <div className="card-foot">
          <span className="open-gc">Open Game Center →</span>
        </div>
      </div>
    )
  }
  return null
}

export default function GameCard({ game, isDemo }: { game: Game; isDemo?: boolean }) {
  const redZone = game.state === 'in' && game.situation?.redZone
  return (
    <div className={`card game ${game.state} ${redZone ? 'redzone' : ''}`}>
      <Link to={`/game/${game.id}`} className="cover" aria-label={`${game.away.team.name} at ${game.home.team.name}`} />
      <div className="teams">
        <TeamRow side={game.away} game={game} />
        <TeamRow side={game.home} game={game} />
      </div>
      <div className="status"><Status game={game} isDemo={isDemo} /></div>
      <Extra game={game} />
    </div>
  )
}
