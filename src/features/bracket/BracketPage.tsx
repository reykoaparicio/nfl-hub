import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { StandingRow } from '../../api'
import QueryState from '../../components/QueryState'
import { readableColor } from '../../lib/color'
import { exportBracketPng } from '../../lib/exportCard'
import { unlockAchievement } from '../../lib/achievements'
import { useLeague } from '../../lib/league'
import { useAuth } from '../auth/authContext'
import CfpBracketView from './CfpBracketView'
import { useStandings } from '../standings/useStandings'
import { useScoreboard } from '../scores/useScoreboard'
import {
  buildConferenceBracket,
  chalkPicks,
  useBracketPicks,
  type ConfBracket,
  type Matchup,
} from './bracketStore'

type ConfViewMode = 'both' | 'afc' | 'nfc'

function TeamSlot({
  row,
  selected,
  disabled,
  onPick,
  placeholder,
}: {
  row: StandingRow | null
  selected: boolean
  disabled: boolean
  onPick: () => void
  placeholder: string
}) {
  if (!row) {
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
      <span className="bk-seed">{row.seed}</span>
      <img src={row.team.logo} alt="" width={20} height={20} />
      <span className="bk-abbr">{row.team.abbr}</span>
      <span className="bk-rec">{row.wins}-{row.losses}{row.ties ? `-${row.ties}` : ''}</span>
      {selected && <span className="bk-check" aria-hidden="true">✓</span>}
    </button>
  )
}

function MatchupCard({
  m,
  onPick,
  tbdTop = 'TBD',
  tbdBottom = 'TBD',
}: {
  m: Matchup
  onPick: (matchId: string, teamId: string) => void
  tbdTop?: string
  tbdBottom?: string
}) {
  const ready = Boolean(m.top && m.bottom)
  return (
    <div className="bk-match">
      <TeamSlot
        row={m.top}
        selected={Boolean(m.top && m.winnerId === m.top.team.id)}
        disabled={!ready}
        placeholder={tbdTop}
        onPick={() => m.top && onPick(m.id, m.top.team.id)}
      />
      <TeamSlot
        row={m.bottom}
        selected={Boolean(m.bottom && m.winnerId === m.bottom.team.id)}
        disabled={!ready}
        placeholder={tbdBottom}
        onPick={() => m.bottom && onPick(m.id, m.bottom.team.id)}
      />
    </div>
  )
}

function ConferenceView({
  b,
  onPick,
}: {
  b: ConfBracket
  onPick: (matchId: string, teamId: string) => void
}) {
  const wcActive = b.wildCard.some((m) => Boolean(m.winnerId))
  const divActive = b.divisional.some((m) => Boolean(m.winnerId))
  const champActive = Boolean(b.championship.winnerId)

  return (
    <section className="card bk-conf">
      <div className="bk-conf-head">
        <h2>{b.name}</h2>
        {b.bye && (
          <span className="bk-bye-pill">
            <img src={b.bye.team.logo} alt="" width={16} height={16} />
            #1 {b.bye.team.abbr} First-Round Bye
          </span>
        )}
      </div>

      <div className="bk-rounds-wrap">
        <div className="bk-rounds">
          <div className="bk-col">
            <h3>Wild Card</h3>
            <div className="bk-stack">
              {b.wildCard.map((m) => (
                <MatchupCard key={m.id} m={m} onPick={onPick} />
              ))}
            </div>
          </div>

          <div className="bk-conn" aria-hidden="true">
            <svg viewBox="0 0 36 260" preserveAspectRatio="none">
              <path d="M0 44 H16 V80 H36" className={wcActive ? 'on' : ''} />
              <path d="M0 130 H16 V182 H36" className={wcActive ? 'on' : ''} />
              <path d="M0 216 H16 V182 H36" className={wcActive ? 'on' : ''} />
            </svg>
          </div>

          <div className="bk-col">
            <h3>Divisional</h3>
            <div className="bk-stack spaced">
              <MatchupCard m={b.divisional[0]} onPick={onPick} tbdBottom="Lowest WC winner" />
              <MatchupCard m={b.divisional[1]} onPick={onPick} tbdTop="WC winner" tbdBottom="WC winner" />
            </div>
          </div>

          <div className="bk-conn" aria-hidden="true">
            <svg viewBox="0 0 36 260" preserveAspectRatio="none">
              <path d="M0 78 H18 V130 H36" className={divActive || champActive ? 'on' : ''} />
              <path d="M0 182 H18 V130 H36" className={divActive || champActive ? 'on' : ''} />
            </svg>
          </div>

          <div className="bk-col">
            <h3>{b.name} Champ</h3>
            <div className="bk-stack center">
              <MatchupCard m={b.championship} onPick={onPick} tbdTop="Div winner" tbdBottom="Div winner" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function BracketPage() {
  const { isCfb } = useLeague()
  const [confMode, setConfMode] = useState<ConfViewMode>('both')
  const query = useStandings()
  const board = useScoreboard()
  const { user, openAuth } = useAuth()
  const { picks, pick, setAll, reset } = useBracketPicks(user?.uid)

  if (isCfb) return <CfpBracketView />

  return (
    <div className="bk-page">
      <div className="bk-header">
        <div>
          <h1>Playoff Bracket</h1>
          <p className="bk-sub">
            Click teams to advance them round by round with automatic NFL Divisional re-seeding.
          </p>
        </div>
        <div className="bk-actions">
          <div className="seg bk-conf-seg" role="group" aria-label="Conference filter">
            <button type="button" className={confMode === 'afc' ? 'on' : ''} onClick={() => setConfMode('afc')}>AFC</button>
            <button type="button" className={confMode === 'nfc' ? 'on' : ''} onClick={() => setConfMode('nfc')}>NFC</button>
            <button type="button" className={confMode === 'both' ? 'on' : ''} onClick={() => setConfMode('both')}>Both</button>
          </div>
          {query.data && (
            <>
              <button
                type="button"
                className="prof-outline-btn"
                onClick={() => {
                  setAll(chalkPicks(query.data.conferences))
                  unlockAchievement(user?.uid, 'bracket_chalk')
                }}
              >
                Auto-fill higher seeds
              </button>
              <button
                type="button"
                className="prof-outline-btn"
                onClick={() => {
                  const afcRaw = query.data.conferences.find((c) => c.name === 'AFC') ?? query.data.conferences[0]
                  const nfcRaw = query.data.conferences.find((c) => c.name === 'NFC') ?? query.data.conferences[1]
                  if (!afcRaw || !nfcRaw) return
                  const afc = buildConferenceBracket(afcRaw.name, afcRaw.seeds, picks)
                  const nfc = buildConferenceBracket(nfcRaw.name, nfcRaw.seeds, picks)
                  const sbChamp =
                    picks.sb && afc.champion?.team.id === picks.sb
                      ? afc.champion
                      : picks.sb && nfc.champion?.team.id === picks.sb
                        ? nfc.champion
                        : null
                  exportBracketPng(afc, nfc, sbChamp, board.data?.current.label)
                  unlockAchievement(user?.uid, 'bracket_export')
                }}
              >
                ↓ Save PNG
              </button>
            </>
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

      <QueryState query={query} what="standings" variant="cards">
        {(data) => {
          const afcRaw = data.conferences.find((c) => c.name === 'AFC') ?? data.conferences[0]
          const nfcRaw = data.conferences.find((c) => c.name === 'NFC') ?? data.conferences[1]
          if (!afcRaw || !nfcRaw) return <p className="msg">Standings unavailable.</p>

          const afc = buildConferenceBracket(afcRaw.name, afcRaw.seeds, picks)
          const nfc = buildConferenceBracket(nfcRaw.name, nfcRaw.seeds, picks)
          const sbTop = afc.champion
          const sbBottom = nfc.champion
          const sbPicked = picks.sb
          const sbChamp =
            sbPicked && sbTop?.team.id === sbPicked
              ? sbTop
              : sbPicked && sbBottom?.team.id === sbPicked
                ? sbBottom
                : null

          const sbMatch: Matchup = {
            id: 'sb',
            label: 'Super Bowl',
            top: sbTop,
            bottom: sbBottom,
            winnerId: sbChamp?.team.id ?? null,
          }

          return (
            <div className="bk-grid">
              {(confMode === 'both' || confMode === 'afc') && <ConferenceView b={afc} onPick={pick} />}

              {confMode === 'both' && (
                <section className="card bk-sb">
                  <span className="bk-sb-eyebrow">Championship</span>
                  <h2>Super Bowl</h2>
                  <MatchupCard
                    m={sbMatch}
                    onPick={(mId, tId) => {
                      pick(mId, tId)
                      unlockAchievement(user?.uid, 'bracket_champ')
                    }}
                    tbdTop="AFC Champion"
                    tbdBottom="NFC Champion"
                  />

                  {sbChamp ? (
                    <div
                      className="bk-champ-banner"
                      style={{
                        borderColor: readableColor(sbChamp.team.color),
                        background: `linear-gradient(120deg, ${readableColor(sbChamp.team.color)}33, var(--bg))`,
                      }}
                    >
                      <span className="bk-trophy" aria-hidden="true">🏆</span>
                      <img src={sbChamp.team.logo} alt="" width={40} height={40} />
                      <div>
                        <small>Your Super Bowl Champion</small>
                        <b>
                          <Link to={`/team/${sbChamp.team.id}`}>{sbChamp.team.name}</Link>
                        </b>
                      </div>
                    </div>
                  ) : (
                    <p className="bk-sb-hint">
                      Pick both conference champions, then click your Super Bowl winner.
                    </p>
                  )}
                </section>
              )}

              {(confMode === 'both' || confMode === 'nfc') && <ConferenceView b={nfc} onPick={pick} />}
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
