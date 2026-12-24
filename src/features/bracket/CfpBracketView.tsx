import { Link } from 'react-router-dom'
import type { PollEntry } from '../../api'
import QueryState from '../../components/QueryState'
import { useCfbRankingsQuery } from '../../hooks/useTeamDirectory'
import { unlockAchievement } from '../../lib/achievements'
import { readableColor } from '../../lib/color'
import { useAuth } from '../auth/authContext'
import { useBracketPicks, type BracketPicks } from './bracketStore'

interface CfpMatch {
  id: string
  label: string
  top: PollEntry | null
  bottom: PollEntry | null
  winner: PollEntry | null
}

function resolve(id: string, label: string, top: PollEntry | null, bottom: PollEntry | null, picks: BracketPicks): CfpMatch {
  const pid = picks[id]
  const winner =
    pid && top?.team.id === pid
      ? top
      : pid && bottom?.team.id === pid
        ? bottom
        : null
  return { id, label, top, bottom, winner }
}

function CfpSlot({
  entry,
  selected,
  disabled,
  placeholder,
  onPick,
}: {
  entry: PollEntry | null
  selected: boolean
  disabled: boolean
  placeholder: string
  onPick: () => void
}) {
  if (!entry) {
    return (
      <div className="bk-slot empty">
        <span className="bk-seed">–</span>
        <span className="bk-tbd">{placeholder}</span>
      </div>
    )
  }
  return (
    <button
      type="button"
      className={`bk-slot ${selected ? 'picked' : ''}`}
      disabled={disabled}
      aria-pressed={selected}
      onClick={onPick}
    >
      <span className="bk-seed">#{entry.rank}</span>
      {entry.team.logo && <img src={entry.team.logo} alt="" width={20} height={20} />}
      <span className="bk-abbr">{entry.team.abbr}</span>
      <span className="bk-rec">{entry.record}</span>
      {selected && <span className="bk-check" aria-hidden="true">✓</span>}
    </button>
  )
}

function CfpMatchCard({
  m,
  onPick,
  tbdTop = 'TBD',
  tbdBottom = 'TBD',
}: {
  m: CfpMatch
  onPick: (matchId: string, teamId: string) => void
  tbdTop?: string
  tbdBottom?: string
}) {
  const ready = Boolean(m.top && m.bottom)
  return (
    <div className="bk-match">
      <CfpSlot
        entry={m.top}
        selected={Boolean(m.top && m.winner?.team.id === m.top.team.id)}
        disabled={!ready}
        placeholder={tbdTop}
        onPick={() => m.top && onPick(m.id, m.top.team.id)}
      />
      <CfpSlot
        entry={m.bottom}
        selected={Boolean(m.bottom && m.winner?.team.id === m.bottom.team.id)}
        disabled={!ready}
        placeholder={tbdBottom}
        onPick={() => m.bottom && onPick(m.id, m.bottom.team.id)}
      />
    </div>
  )
}

export default function CfpBracketView() {
  const rankingsQ = useCfbRankingsQuery()
  const { user, openAuth } = useAuth()
  const { picks, pick, setAll, reset } = useBracketPicks(user ? `${user.uid}:cfb` : 'guest:cfb')

  return (
    <div className="bk-page">
      <div className="bk-header">
        <div>
          <h1>12-Team CFP Bracket</h1>
          <p className="bk-sub">
            Seeded live from official College Football Playoff rankings. Top 4 seeds earn First-Round Byes.
          </p>
        </div>
        <div className="bk-actions">
          {rankingsQ.data && (
            <button
              type="button"
              className="prof-outline-btn"
              onClick={() => {
                const poll =
                  rankingsQ.data.find((p) => /playoff seedings|cfp seedings/i.test(p.name)) ??
                  rankingsQ.data.find((p) => /playoff committee|cfp rankings/i.test(p.name)) ??
                  rankingsQ.data[0]
                const s = (n: number) => poll?.ranks[n - 1]
                if (!s(12)) return
                setAll({
                  'cfp-r1-1': s(8)!.team.id,
                  'cfp-r1-2': s(5)!.team.id,
                  'cfp-r1-3': s(6)!.team.id,
                  'cfp-r1-4': s(7)!.team.id,
                  'cfp-qf-1': s(1)!.team.id,
                  'cfp-qf-2': s(4)!.team.id,
                  'cfp-qf-3': s(3)!.team.id,
                  'cfp-qf-4': s(2)!.team.id,
                  'cfp-sf-1': s(1)!.team.id,
                  'cfp-sf-2': s(2)!.team.id,
                  'cfp-nat': s(1)!.team.id,
                })
                unlockAchievement(user?.uid, 'bracket_chalk')
              }}
            >
              Auto-fill higher seeds
            </button>
          )}
          <button
            type="button"
            className="prof-outline-btn"
            disabled={Object.keys(picks).length === 0}
            onClick={reset}
          >
            Reset
          </button>
          {!user && (
            <button type="button" className="signin-btn" onClick={() => openAuth('signin')}>
              Sign in to save
            </button>
          )}
        </div>
      </div>

      <QueryState query={rankingsQ} what="CFP seedings" variant="cards">
        {(polls) => {
          const poll =
            polls.find((p) => /playoff seedings|cfp seedings/i.test(p.name)) ??
            polls.find((p) => /playoff committee|cfp rankings/i.test(p.name)) ??
            polls[0]
          const top12 = (poll?.ranks ?? []).slice(0, 12).map((r, i) => ({ ...r, rank: i + 1 }))
          if (top12.length < 12) return <p className="msg">CFP 12-team seedings unavailable.</p>

          const s = (n: number) => top12[n - 1] ?? null

          const r1_1 = resolve('cfp-r1-1', 'First Round', s(8), s(9), picks)
          const r1_2 = resolve('cfp-r1-2', 'First Round', s(5), s(12), picks)
          const r1_3 = resolve('cfp-r1-3', 'First Round', s(6), s(11), picks)
          const r1_4 = resolve('cfp-r1-4', 'First Round', s(7), s(10), picks)

          const qf_1 = resolve('cfp-qf-1', 'Quarterfinal', s(1), r1_1.winner, picks)
          const qf_2 = resolve('cfp-qf-2', 'Quarterfinal', s(4), r1_2.winner, picks)
          const qf_3 = resolve('cfp-qf-3', 'Quarterfinal', s(3), r1_3.winner, picks)
          const qf_4 = resolve('cfp-qf-4', 'Quarterfinal', s(2), r1_4.winner, picks)

          const sf_1 = resolve('cfp-sf-1', 'Semifinal', qf_1.winner, qf_2.winner, picks)
          const sf_2 = resolve('cfp-sf-2', 'Semifinal', qf_3.winner, qf_4.winner, picks)

          const nat = resolve('cfp-nat', 'National Championship', sf_1.winner, sf_2.winner, picks)

          return (
            <div className="bk-grid">
              <section className="card bk-conf">
                <div className="bk-conf-head">
                  <h2>12-Team Playoff Tree</h2>
                  <div className="cfb-byes">
                    {[1, 2, 3, 4].map((n) => {
                      const b = s(n)
                      return b && (
                        <span key={b.team.id} className="bk-bye-pill">
                          {b.team.logo && <img src={b.team.logo} alt="" width={15} height={15} />}
                          #{n} {b.team.abbr} Bye
                        </span>
                      )
                    })}
                  </div>
                </div>

                <div className="cfp-rounds">
                  <div className="bk-col">
                    <h3>First Round</h3>
                    <div className="bk-stack">
                      <CfpMatchCard m={r1_1} onPick={pick} />
                      <CfpMatchCard m={r1_2} onPick={pick} />
                      <CfpMatchCard m={r1_3} onPick={pick} />
                      <CfpMatchCard m={r1_4} onPick={pick} />
                    </div>
                  </div>

                  <div className="bk-col">
                    <h3>Quarterfinals (NY6)</h3>
                    <div className="bk-stack">
                      <CfpMatchCard m={qf_1} onPick={pick} tbdBottom="#8/#9 winner" />
                      <CfpMatchCard m={qf_2} onPick={pick} tbdBottom="#5/#12 winner" />
                      <CfpMatchCard m={qf_3} onPick={pick} tbdBottom="#6/#11 winner" />
                      <CfpMatchCard m={qf_4} onPick={pick} tbdBottom="#7/#10 winner" />
                    </div>
                  </div>

                  <div className="bk-col">
                    <h3>Semifinals</h3>
                    <div className="bk-stack spaced">
                      <CfpMatchCard m={sf_1} onPick={pick} tbdTop="QF 1 winner" tbdBottom="QF 2 winner" />
                      <CfpMatchCard m={sf_2} onPick={pick} tbdTop="QF 3 winner" tbdBottom="QF 4 winner" />
                    </div>
                  </div>
                </div>
              </section>

              <section className="card bk-sb">
                <span className="bk-sb-eyebrow">CFP Championship</span>
                <h2>National Championship</h2>
                <CfpMatchCard
                  m={nat}
                  onPick={(mId, tId) => {
                    pick(mId, tId)
                    unlockAchievement(user?.uid, 'bracket_champ')
                  }}
                  tbdTop="Semifinal 1 Winner"
                  tbdBottom="Semifinal 2 Winner"
                />

                {nat.winner ? (
                  <div
                    className="bk-champ-banner"
                    style={{
                      borderColor: readableColor(nat.winner.team.color),
                      background: `linear-gradient(120deg, ${readableColor(nat.winner.team.color)}33, var(--bg))`,
                    }}
                  >
                    <span className="bk-trophy" aria-hidden="true">🏆</span>
                    {nat.winner.team.logo && <img src={nat.winner.team.logo} alt="" width={40} height={40} />}
                    <div>
                      <small>Your CFP National Champion</small>
                      <b>
                        <Link to={`/team/${nat.winner.team.id}`}>{nat.winner.team.name}</Link>
                      </b>
                    </div>
                  </div>
                ) : (
                  <p className="bk-sb-hint">
                    Advance teams through the First Round, Quarterfinals, and Semifinals to crown your National Champion.
                  </p>
                )}
              </section>
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
