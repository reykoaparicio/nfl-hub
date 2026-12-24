import { useState } from 'react'
import type { GameDetail, PlayerCategory } from '../../api'
import Tabs from '../../components/Tabs'
import { readableColor } from '../../lib/color'
import { FANTASY_LABELS, useFantasyFormat, type FantasyFormat } from '../../lib/fantasy'
import PlayerCard from './PlayerCard'
import TeamStatsPanel from './TeamStatsPanel'

type TeamPick = 'both' | 'away' | 'home'
type CatPick = 'all' | PlayerCategory
const FORMATS: FantasyFormat[] = ['ppr', 'half', 'std']
const CATS: { id: CatPick; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'passing', label: 'Passing' },
  { id: 'rushing', label: 'Rushing' },
  { id: 'receiving', label: 'Receiving' },
  { id: 'defensive', label: 'Defense' },
]

export default function BoxScoreTab({ d }: { d: GameDetail }) {
  const [team, setTeam] = useState<TeamPick>('both')
  const [cat, setCat] = useState<CatPick>('all')
  const { format, setFormat } = useFantasyFormat()
  const { away, home } = d.game

  const teams = [
    { pick: 'away' as const, side: away },
    { pick: 'home' as const, side: home },
  ].filter((t) => team === 'both' || team === t.pick)

  return (
    <>
      <h2 className="section">Team stats</h2>
      <TeamStatsPanel d={d} />

      <h2 className="section">Players</h2>
      {d.players.length === 0 ? <p className="msg">Player stats aren’t available yet.</p> : (
        <>
          <div className="player-controls">
            <Tabs
              tabs={[
                { id: 'both' as const, label: 'Both teams' },
                { id: 'away' as const, label: away.team.name },
                { id: 'home' as const, label: home.team.name },
              ]}
              value={team} onChange={setTeam}
            />
            <Tabs tabs={CATS} value={cat} onChange={setCat} />
            <div className="seg fpts-seg box-fpts-seg" role="group" aria-label="Fantasy scoring format">
              {FORMATS.map((f) => (
                <button key={f} type="button" className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
                  {FANTASY_LABELS[f]}
                </button>
              ))}
            </div>
          </div>
          <div className={`player-cols ${teams.length === 2 ? 'two' : ''}`}>
            {teams.map(({ side }) => (
              <div key={side.team.id}>
                {d.players
                  .filter((t) => t.teamId === side.team.id && (cat === 'all' || t.category === cat))
                  .map((t) => <PlayerCard key={t.category} table={t} teamColor={readableColor(side.team.color)} />)}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
