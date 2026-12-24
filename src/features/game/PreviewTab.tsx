import { Link } from 'react-router-dom'
import type { GameDetail, LastGameItem, PreviewInjury } from '../../api'
import { useTeamDirectory } from '../../hooks/useTeamDirectory'
import { readableColor } from '../../lib/color'
import { useGamePicks } from '../../lib/picks'
import { unlockAchievement } from '../../lib/achievements'
import { useAuth } from '../auth/authContext'
import Avatar from './Avatar'

function injTone(status: string): 'out' | 'doubt' | 'quest' {
  const s = status.toLowerCase()
  if (s.includes('out') || s.includes('ir') || s.includes('injur')) return 'out'
  if (s.includes('doubt')) return 'doubt'
  return 'quest'
}

function LastFiveStrip({
  label,
  logo,
  items,
}: {
  label: string
  logo: string
  items: LastGameItem[]
}) {
  if (items.length === 0) return null
  return (
    <div className="pv-l5-col">
      <div className="pv-l5-head">
        <img src={logo} alt="" width={18} height={18} />
        <b>{label}</b>
        <small>Last {items.length}</small>
      </div>
      <div className="pv-l5-pills">
        {items.map((g) => (
          <Link
            key={g.id || `${g.week}-${g.oppAbbr}`}
            to={g.id ? `/game/${g.id}` : '#'}
            className={`pv-l5-pill res-${g.result || 'none'}`}
            title={`Wk ${g.week}: ${g.atVs} ${g.oppAbbr} (${g.score})`}
          >
            <span className="pv-l5-wl">{g.result || '–'}</span>
            <span className="pv-l5-opp">{g.atVs} {g.oppAbbr}</span>
            <small className="num">{g.score}</small>
          </Link>
        ))}
      </div>
    </div>
  )
}

function InjuryColumn({
  teamName,
  logo,
  color,
  items,
}: {
  teamName: string
  logo: string
  color: string
  items: PreviewInjury[]
}) {
  return (
    <div className="pv-inj-col">
      <div className="pv-inj-head">
        <img src={logo} alt="" width={18} height={18} />
        <b>{teamName}</b>
        <span className="pv-inj-cnt">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="pv-inj-clean">No players listed on the injury report.</p>
      ) : (
        <ul className="pv-inj-list">
          {items.map((p) => {
            const tone = injTone(p.status)
            return (
              <li key={`${p.id}-${p.name}`}>
                <Link to={p.id ? `/player/${p.id}` : '#'} className="pv-inj-row">
                  <Avatar name={p.name} jersey="" headshot={p.headshot} teamColor={color} />
                  <div className="pv-inj-info">
                    <b>{p.name}</b>
                    <small>{[p.position, p.detail].filter(Boolean).join(' · ') || 'Injury report'}</small>
                  </div>
                  <span className={`pv-inj-tag ${tone}`}>{p.status}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function PreviewTab({
  d,
  onOpenLineups,
}: {
  d: GameDetail
  onOpenLineups: () => void
}) {
  const { game, preview } = d
  const { dir } = useTeamDirectory()
  const { user } = useAuth()
  const { picks, getPick, togglePick } = useGamePicks(user?.uid)

  const awayColor = readableColor(game.away.team.color)
  const homeColor = readableColor(game.home.team.color)
  const awayInfo = dir.get(game.away.team.id)
  const homeInfo = dir.get(game.home.team.id)
  const pickedId = getPick(game.id)

  const awayGames = awayInfo ? Math.max(1, awayInfo.row.wins + awayInfo.row.losses + awayInfo.row.ties) : 0
  const homeGames = homeInfo ? Math.max(1, homeInfo.row.wins + homeInfo.row.losses + homeInfo.row.ties) : 0
  const awayPpg = awayInfo ? awayInfo.row.pf / awayGames : null
  const homePpg = homeInfo ? homeInfo.row.pf / homeGames : null
  const awayPapg = awayInfo ? awayInfo.row.pa / awayGames : null
  const homePapg = homeInfo ? homeInfo.row.pa / homeGames : null

  const tapeRows = awayInfo && homeInfo
    ? [
        {
          label: 'Record',
          away: `${awayInfo.row.wins}-${awayInfo.row.losses}${awayInfo.row.ties ? `-${awayInfo.row.ties}` : ''}`,
          home: `${homeInfo.row.wins}-${homeInfo.row.losses}${homeInfo.row.ties ? `-${homeInfo.row.ties}` : ''}`,
          av: awayInfo.row.wins / awayGames,
          hv: homeInfo.row.wins / homeGames,
        },
        {
          label: 'Points / Game',
          away: awayPpg!.toFixed(1),
          home: homePpg!.toFixed(1),
          av: awayPpg!,
          hv: homePpg!,
        },
        {
          label: 'Points Allowed / G',
          away: awayPapg!.toFixed(1),
          home: homePapg!.toFixed(1),
          av: awayPapg!,
          hv: homePapg!,
          lowerBetter: true,
        },
        {
          label: 'Point Diff',
          away: awayInfo.row.diff,
          home: homeInfo.row.diff,
          av: parseFloat(awayInfo.row.diff),
          hv: parseFloat(homeInfo.row.diff),
        },
        {
          label: 'Road vs Home',
          away: `${awayInfo.row.road} road`,
          home: `${homeInfo.row.home} home`,
          av: null,
          hv: null,
        },
        {
          label: 'Streak',
          away: awayInfo.row.streak || '–',
          home: homeInfo.row.streak || '–',
          av: null,
          hv: null,
        },
      ]
    : []

  const predictor = preview?.predictor
  const awayWinFav = predictor ? predictor.awayPct >= predictor.homePct : false

  return (
    <div className="pv-stack">
      {/* 1. Quick Action Strip: Pick Winner + Projected Lineups CTA */}
      <section className="card pv-cta-bar">
        <div className="pv-pick-block">
          <span className="pv-eyebrow">PRE-GAME PICK&apos;EM · LOCKS AT KICKOFF</span>
          <div className="pv-pick-btns">
            {[game.away, game.home].map((s) => {
              const on = pickedId === s.team.id
              return (
                <button
                  key={s.team.id}
                  type="button"
                  className={`pv-pick-btn ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  onClick={() => {
                    if (!on) {
                      unlockAchievement(user?.uid, 'pickem_first')
                      const nextCount = Object.keys(picks).length + (pickedId ? 0 : 1)
                      if (nextCount >= 5) unlockAchievement(user?.uid, 'pickem_five')
                    }
                    togglePick(game.id, s.team.id)
                  }}
                >
                  <img src={s.team.logo} alt="" width={18} height={18} />
                  <span>{on ? `✓ Picked ${s.team.abbr}` : `Pick ${s.team.abbr} to win`}</span>
                </button>
              )
            })}
          </div>
        </div>
        <button type="button" className="signin-btn pv-lineups-cta" onClick={onOpenLineups}>
          Projected Starting Lineups →
        </button>
      </section>

      {/* 2. Matchup Predictor + Game-Day Info (Venue / Weather / Broadcast) */}
      <div className="pv-top-grid">
        {predictor && (
          <section className="card pv-card">
            <div className="pv-card-head">
              <div>
                <span className="pv-eyebrow">ESPN ANALYTICS</span>
                <h3>Matchup Predictor</h3>
              </div>
              <span className="pv-fav-pill" style={{ borderColor: `${awayWinFav ? awayColor : homeColor}66`, color: awayWinFav ? awayColor : homeColor }}>
                {awayWinFav ? game.away.team.abbr : game.home.team.abbr} favored
              </span>
            </div>

            <div className="pv-pred-nums">
              <div className="pv-pred-side">
                <img src={game.away.team.logo} alt="" width={24} height={24} />
                <div>
                  <b className="num" style={{ color: awayColor }}>{predictor.awayPct.toFixed(1)}%</b>
                  <small>{game.away.team.abbr}</small>
                </div>
              </div>
              <div className="pv-pred-side right">
                <div>
                  <b className="num" style={{ color: homeColor }}>{predictor.homePct.toFixed(1)}%</b>
                  <small>{game.home.team.abbr}</small>
                </div>
                <img src={game.home.team.logo} alt="" width={24} height={24} />
              </div>
            </div>

            <div className="pv-pred-bar" aria-label={`Win probability: ${game.away.team.abbr} ${predictor.awayPct}%, ${game.home.team.abbr} ${predictor.homePct}%`}>
              <span style={{ width: `${predictor.awayPct}%`, background: awayColor }} />
              <span style={{ width: `${predictor.homePct}%`, background: homeColor }} />
            </div>

            <p className="pv-pred-note">
              Pre-game win probability model incorporating team efficiency, roster health, and home-field advantage.
            </p>
          </section>
        )}

        <section className="card pv-card pv-venue-card">
          {preview?.venue?.image && (
            <img src={preview.venue.image} alt="" className="pv-venue-bg" aria-hidden="true" />
          )}
          <div className="pv-venue-inner">
            <span className="pv-eyebrow">GAME-DAY CONDITIONS</span>
            <h3>{preview?.venue?.name || game.venue || 'Stadium TBD'}</h3>
            {preview?.venue?.city && <p className="pv-venue-sub">{preview.venue.city}</p>}

            <div className="pv-info-chips">
              {preview?.weather && (
                <span className="pv-chip">
                  🌡️ <b>{preview.weather.temp}°F</b>
                  {preview.weather.gust != null && ` · Wind ${preview.weather.gust} mph`}
                  {preview.weather.precip != null && preview.weather.precip > 0 && ` · ${preview.weather.precip}% rain`}
                </span>
              )}
              {preview?.venue?.grass != null && (
                <span className="pv-chip">
                  🏟️ {preview.venue.grass ? 'Natural Grass' : 'Artificial Turf'}
                </span>
              )}
              {game.broadcast && (
                <span className="pv-chip">📺 {game.broadcast}</span>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* 3. Season Team Snapshot + Last 5 Form */}
      {(tapeRows.length > 0 || (preview && (preview.lastFive.away.length > 0 || preview.lastFive.home.length > 0))) && (
        <section className="card pv-card">
          <div className="pv-card-head">
            <div>
              <span className="pv-eyebrow">TEAM MATCHUP</span>
              <h3>Season Snapshot &amp; Recent Form</h3>
            </div>
            <Link to={`/compare?mode=teams&ta=${game.away.team.id}&tb=${game.home.team.id}`} className="pv-more-link">
              Full Team Compare →
            </Link>
          </div>

          {tapeRows.length > 0 && (
            <div className="pv-tape">
              <div className="pv-tape-head">
                <span style={{ color: awayColor }}>
                  <img src={game.away.team.logo} alt="" width={18} height={18} />
                  {game.away.team.name}
                  {awayInfo?.row.seed && <small>#{awayInfo.row.seed} {awayInfo.conf}</small>}
                </span>
                <span style={{ color: homeColor }}>
                  {homeInfo?.row.seed && <small>#{homeInfo.row.seed} {homeInfo.conf}</small>}
                  {game.home.team.name}
                  <img src={game.home.team.logo} alt="" width={18} height={18} />
                </span>
              </div>

              {tapeRows.map((r) => {
                const ok = r.av != null && r.hv != null && Number.isFinite(r.av) && Number.isFinite(r.hv)
                const awayLeads = ok && (r.lowerBetter ? r.av! < r.hv! : r.av! > r.hv!)
                const homeLeads = ok && (r.lowerBetter ? r.hv! < r.av! : r.hv! > r.av!)
                return (
                  <div key={r.label} className="pv-tape-row">
                    <span className={`num ${awayLeads ? 'lead' : ''}`}>{r.away}</span>
                    <span className="pv-tape-lbl">{r.label}</span>
                    <span className={`num ${homeLeads ? 'lead' : ''}`}>{r.home}</span>
                  </div>
                )
              })}
            </div>
          )}

          {preview && (preview.lastFive.away.length > 0 || preview.lastFive.home.length > 0) && (
            <div className="pv-l5-grid">
              <LastFiveStrip label={game.away.team.abbr} logo={game.away.team.logo} items={preview.lastFive.away} />
              <LastFiveStrip label={game.home.team.abbr} logo={game.home.team.logo} items={preview.lastFive.home} />
            </div>
          )}
        </section>
      )}

      {/* 4. Season Stat Leaders Head-to-Head */}
      {preview && preview.leaders.length > 0 && (
        <section className="card pv-card">
          <div className="pv-card-head">
            <div>
              <span className="pv-eyebrow">PLAYERS TO WATCH</span>
              <h3>Season Leaders Matchup</h3>
            </div>
          </div>

          <div className="pv-leaders-list">
            {preview.leaders.map((row) => (
              <div key={row.category} className="pv-ldr-row">
                <div className="pv-ldr-side left">
                  {row.away ? (
                    <Link to={`/player/${row.away.id}`} className="pv-ldr-who">
                      <Avatar name={row.away.name} jersey={row.away.jersey} headshot={row.away.headshot} teamColor={awayColor} />
                      <div>
                        <b>{row.away.name}</b>
                        <small>{[row.away.position, row.away.jersey && `#${row.away.jersey}`].filter(Boolean).join(' · ')}</small>
                        <span className="pv-ldr-line num">{row.away.line}</span>
                      </div>
                    </Link>
                  ) : <span className="hint">—</span>}
                </div>

                <div className="pv-ldr-mid">
                  <span className="pv-ldr-cat">{row.title}</span>
                  {row.away && row.home && (
                    <Link to={`/compare?a=${row.away.id}&b=${row.home.id}`} className="pv-ldr-cmp">
                      ⇄ Compare
                    </Link>
                  )}
                </div>

                <div className="pv-ldr-side right">
                  {row.home ? (
                    <Link to={`/player/${row.home.id}`} className="pv-ldr-who right">
                      <div>
                        <b>{row.home.name}</b>
                        <small>{[row.home.position, row.home.jersey && `#${row.home.jersey}`].filter(Boolean).join(' · ')}</small>
                        <span className="pv-ldr-line num">{row.home.line}</span>
                      </div>
                      <Avatar name={row.home.name} jersey={row.home.jersey} headshot={row.home.headshot} teamColor={homeColor} />
                    </Link>
                  ) : <span className="hint">—</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Game-Day Injury Report */}
      {preview && (
        <section className="card pv-card">
          <div className="pv-card-head">
            <div>
              <span className="pv-eyebrow">ROSTER HEALTH</span>
              <h3>Injury Report</h3>
            </div>
          </div>

          <div className="pv-inj-grid">
            <InjuryColumn teamName={game.away.team.name} logo={game.away.team.logo} color={awayColor} items={preview.injuries.away} />
            <InjuryColumn teamName={game.home.team.name} logo={game.home.team.logo} color={homeColor} items={preview.injuries.home} />
          </div>
        </section>
      )}
    </div>
  )
}
