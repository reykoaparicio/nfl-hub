import { Link } from 'react-router-dom'
import type { GameDetail, Side } from '../../api'
import { readableColor } from '../../lib/color'
import FieldVisualizer from './FieldVisualizer'

const periodLabel = (i: number) => (i < 4 ? `Q${i + 1}` : i === 4 ? 'OT' : `OT${i - 3}`)

function TeamBlock({ s, isLoser }: { s: Side; isLoser?: boolean }) {
  return (
    <Link to={`/team/${s.team.id}`} className={`hteam ${isLoser ? 'dim' : ''}`}>
      <img src={s.team.logo} alt="" width={64} height={64} />
      <b>{s.team.name}</b>
      <small>{s.record}</small>
    </Link>
  )
}

function LineScore({ game }: { game: GameDetail['game'] }) {
  const periods = Math.max(game.away.linescores.length, game.home.linescores.length)
  if (periods === 0) return null
  const cols = Array.from({ length: periods }, (_, i) => i)
  return (
    <table className="linescore" aria-label="Quarter-by-quarter score">
      <thead><tr><th />{cols.map((i) => <th key={i}>{periodLabel(i)}</th>)}<th>T</th></tr></thead>
      <tbody>
        {[game.away, game.home].map((s) => (
          <tr key={s.team.id} className={s.winner ? 'ls-win' : ''}>
            <td>{s.team.abbr}</td>
            {cols.map((i) => <td key={i}>{s.linescores[i] ?? '–'}</td>)}
            <td className="tot"><b>{s.score}{s.winner && <span className="wdot" aria-label="Winner" />}</b></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function GameHeader({ game }: { game: GameDetail['game'] }) {
  const kickoff = new Date(game.date).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  const awayColor = readableColor(game.away.team.color)
  const homeColor = readableColor(game.home.team.color)
  const isPost = game.state === 'post'

  return (
    <div
      className="card ghead"
      style={{
        background: `radial-gradient(circle at 12% 35%, ${awayColor}2b, transparent 48%), radial-gradient(circle at 88% 35%, ${homeColor}2b, transparent 48%), var(--card)`,
      }}
    >
      <div className="hrow">
        <TeamBlock s={game.away} isLoser={isPost && !game.away.winner} />
        <div className="hscore">
          {game.state === 'pre' ? (
            <div className="when">{kickoff}</div>
          ) : (
            <div className="nums">
              <span className={isPost && !game.away.winner ? 's-dim' : 's-val'}>{game.away.score}</span>
              <span className="s-sep">–</span>
              <span className={isPost && !game.home.winner ? 's-dim' : 's-val'}>{game.home.score}</span>
            </div>
          )}
          <div className={`hstatus ${game.state}`}>
            {game.state === 'in' && <span className="live-dot" />}
            {game.statusText}
          </div>
          {game.state === 'pre' && game.odds && (
            <div className="ghead-odds" title="Pre-game betting odds (Point Spread & Over/Under)">
              <span className="odds-tag">ODDS</span>
              <span>Spread <b>{game.odds.details}</b></span>
              {game.odds.overUnder != null && <span>· O/U <b>{game.odds.overUnder}</b></span>}
            </div>
          )}
        </div>
        <TeamBlock s={game.home} isLoser={isPost && !game.home.winner} />
      </div>

      {game.state !== 'pre' && <LineScore game={game} />}
      {game.state === 'in' && <FieldVisualizer game={game} />}

      <div className="meta ghead-meta">
        <span>{[game.venue, game.broadcast].filter(Boolean).join(' · ')}</span>
        <Link
          to={`/compare?mode=teams&ta=${game.away.team.id}&tb=${game.home.team.id}`}
          className="ghead-cmp"
        >
          ⇄ Compare teams
        </Link>
      </div>
    </div>
  )
}
