import type { GameDetail, Side } from '../../api'
import QueryState from '../../components/QueryState'
import { useStandingsQuery } from '../../hooks/useTeamDirectory'
import { fmtRecord, parseRecord } from '../../lib/format'
import { useLeague } from '../../lib/league'
import StandingsTable from '../standings/StandingsTable'

const after = (rec: string, won: boolean) => {
  const r = parseRecord(rec)
  return fmtRecord(won ? { ...r, w: r.w + 1 } : { ...r, l: r.l + 1 })
}

function WhatIf({ winner, loser }: { winner: Side; loser: Side }) {
  return (
    <div className="whatif">
      <b>If {winner.team.abbr} wins</b>
      <span>{winner.team.abbr} {after(winner.record, true)}</span>
      <span>{loser.team.abbr} {after(loser.record, false)}</span>
    </div>
  )
}

export default function StandingsImpactTab({ d }: { d: GameDetail }) {
  const { isCfb } = useLeague()
  const query = useStandingsQuery()
  const { away, home, state } = d.game

  return (
    <QueryState query={query} what="standings">
      {(s) => {
        const ids = [away.team.id, home.team.id]
        const divs = s.conferences.flatMap((c) =>
          c.divisions.filter((dv) => dv.rows.some((r) => ids.includes(r.team.id))).map((dv) => ({ ...dv, conf: c.name })))
        const sameDiv = divs.length === 1
        const sameConf = divs.length > 0 && new Set(divs.map((x) => x.conf)).size === 1
        return (
          <>
            <div className="card">
              <b>
                {isCfb
                  ? (sameDiv || sameConf ? 'Conference game' : 'Non-conference game')
                  : (sameDiv ? 'Division game' : sameConf ? 'Conference game' : 'Non-conference game')}
              </b>
              <p className="note">
                {isCfb
                  ? (sameDiv || sameConf
                      ? 'Counts toward both schools’ conference standings and title game race.'
                      : 'Non-conference matchup — impacts overall record and College Football Playoff resume.')
                  : sameDiv
                    ? 'Counts toward the division race and both teams’ conference record — the first tiebreakers.'
                    : sameConf
                      ? 'Counts toward both teams’ conference record, a key wild-card tiebreaker.'
                      : 'Only affects overall record; no division or conference tiebreaker impact.'}
              </p>
              {state === 'pre' && (
                <div className="whatifs"><WhatIf winner={away} loser={home} /><WhatIf winner={home} loser={away} /></div>
              )}
              {state !== 'pre' && <p className="note">Tables below use current standings{state === 'in' ? ' — this game isn’t counted until it ends' : ''}.</p>}
            </div>
            {divs.map((dv) => (
              <div className="card" key={dv.name}>
                <h3>{dv.name}</h3>
                <StandingsTable rows={dv.rows} highlight={ids} />
              </div>
            ))}
          </>
        )
      }}
    </QueryState>
  )
}
