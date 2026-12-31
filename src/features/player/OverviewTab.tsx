import { Link } from 'react-router-dom'
import type { GameLog, PlayerProfile } from '../../api'
import { toDarkLogoUrl } from '../../api/mappers'
import { readableColor } from '../../lib/color'
import { FANTASY_LABELS, fantasyFromLogRow, hasFantasyLog, useFantasyFormat } from '../../lib/fantasy'
import { useLeague } from '../../lib/league'
import GameLogTable from './GameLogTable'
import TrendChart from './TrendChart'

/** Official ESPN NCAA school IDs for rendering mini college logos in NFL player Bio & Vitals. */
const COLLEGE_LOGO_ID: Record<string, string> = {
  alabama: '333', arkansas: '8', auburn: '2', florida: '57', georgia: '61', kentucky: '96',
  lsu: '99', 'louisiana state': '99', 'ole miss': '145', mississippi: '145', 'mississippi state': '344',
  missouri: '142', oklahoma: '201', 'south carolina': '2579', tennessee: '2633', texas: '251',
  'texas a&m': '245', vanderbilt: '238', illinois: '356', indiana: '84', iowa: '2294',
  maryland: '120', michigan: '130', 'michigan state': '127', minnesota: '135', nebraska: '158',
  northwestern: '77', 'ohio state': '194', oregon: '2483', 'penn state': '213', purdue: '2509',
  rutgers: '164', ucla: '26', usc: '30', washington: '264', wisconsin: '275',
  'boston college': '103', california: '25', cal: '25', clemson: '228', duke: '150',
  'florida state': '52', 'georgia tech': '59', louisville: '97', miami: '2390', 'notre dame': '87',
  'north carolina': '153', 'nc state': '152', 'north carolina state': '152', pittsburgh: '221',
  smu: '2567', stanford: '24', syracuse: '183', virginia: '258', 'virginia tech': '259',
  'wake forest': '154', arizona: '12', 'arizona state': '9', baylor: '239', byu: '252',
  cincinnati: '2132', colorado: '38', houston: '248', 'iowa state': '66', kansas: '2305',
  'kansas state': '2306', 'oklahoma state': '197', tcu: '2628', 'texas tech': '2641',
  ucf: '2116', utah: '254', 'west virginia': '277', 'boise state': '68', 'oregon state': '204',
  'washington state': '265', memphis: '235', tulane: '2655', unlv: '2439', usf: '58',
  navy: '2426', army: '349', 'air force': '2005', hawaii: '62', 'san diego state': '21',
  'fresno state': '278', wyoming: '2751', 'colorado state': '36', 'utah state': '328',
  'north dakota state': '2449', 'south dakota state': '2571', 'james madison': '256',
  'appalachian state': '2026', 'coastal carolina': '324', marshall: '276', 'east carolina': '151',
  temple: '218', rice: '242', tulsa: '202', uconn: '41', connecticut: '41', buffalo: '2084',
  toledo: '2649', 'northern illinois': '2459', 'western michigan': '2711', 'central michigan': '2117',
}

function collegeLogoUrl(college?: string): string | null {
  if (!college) return null
  const key = college.trim().toLowerCase()
  const id = COLLEGE_LOGO_ID[key]
  if (!id) return null
  return toDarkLogoUrl(`https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png`)
}

function isTopTen(rank: string): boolean {
  const m = /^(\d+)/.exec(rank.trim())
  return m != null && Number(m[1]) <= 10
}

export default function OverviewTab({ p, log }: { p: PlayerProfile; log?: GameLog }) {
  const { isCfb } = useLeague()
  const { format } = useFantasyFormat()
  const teamColor = readableColor(p.team?.color ?? '#555')
  const measurables = [p.height, p.weight].filter(Boolean).join(' / ')
  const recent = log?.games.slice(0, 5) ?? []
  const recentResults = recent.map((g) => g.result.trim().charAt(0).toUpperCase()).filter((r) => r === 'W' || r === 'L' || r === 'T')

  const fantasyAvg = (() => {
    if (!log || !log.games.length || !hasFantasyLog(log.names)) return null
    const vals = log.games
      .map((g) => fantasyFromLogRow(log.names, g.stats, format))
      .filter((v): v is number => v != null)
    if (!vals.length) return null
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
  })()

  const bio: [string, string][] = [
    ['Position', p.positionName || p.position],
    ['Height / Weight', measurables],
    ['Age', p.age != null ? `${p.age}` : ''],
    [isCfb ? 'Hometown' : 'Born', p.born],
    ...(isCfb ? [] : [['College', p.college] as [string, string]]),
    [isCfb ? 'Class' : 'Experience', p.experience],
    ['Draft', p.draft],
    ['Status', p.status],
  ]

  return (
    <div className="team-cols">
      <div>
        {p.summary.length > 0 && (
          <>
            <h2 className="section">{p.summaryTitle || 'Season'}</h2>
            <div className="tiles">
              {p.summary.map((s) => {
                const top = Boolean(s.rank && isTopTen(s.rank))
                return (
                  <div
                    className={`tile ${top ? 'tile-top' : ''}`}
                    key={s.label}
                    style={{ borderTopColor: teamColor }}
                  >
                    <b className="num">{s.value}</b>
                    <span>{s.label}</span>
                    {s.rank && <small className={top ? 'rank-hot' : ''}>{s.rank} in {isCfb ? 'FBS' : 'NFL'}</small>}
                  </div>
                )
              })}
              {fantasyAvg && (
                <div className="tile tile-fpts" style={{ borderTopColor: 'var(--accent)' }}>
                  <b className="num">{fantasyAvg}</b>
                  <span>{FANTASY_LABELS[format]} PPG</span>
                  <small>Fantasy avg</small>
                </div>
              )}
            </div>
          </>
        )}
        {log && log.games.length >= 2 && (
          <div style={{ marginTop: 14 }}>
            <TrendChart log={log} color={teamColor} />
          </div>
        )}
        {recent.length > 0 && log && (
          <>
            <div className="sec-row">
              <h2 className="section">Last 5 games</h2>
              {recentResults.length > 0 && (
                <div className="form-dots" aria-label="Recent game outcomes">
                  {recentResults.map((r, i) => (
                    <span key={i} className={`wl wl-${r}`}>{r}</span>
                  ))}
                </div>
              )}
            </div>
            <GameLogTable log={{ ...log, games: recent }} />
          </>
        )}
      </div>
      <div>
        <h2 className="section">Bio &amp; Vitals</h2>
        <div className="card bio">
          {p.team && (
            <div>
              <span>Team</span>
              <Link to={`/team/${p.team.id}`} className="bio-team">
                {p.team.logo && <img src={p.team.logo} alt="" width={18} height={18} />}
                <b>{p.team.name}</b>
              </Link>
            </div>
          )}
          {bio.filter(([, v]) => v).map(([k, v]) => {
            const colLogo = k === 'College' ? collegeLogoUrl(v) : null
            return (
              <div key={k}>
                <span>{k}</span>
                {colLogo ? (
                  <b className="bio-team">
                    <img src={colLogo} alt="" width={18} height={18} />
                    <span>{v}</span>
                  </b>
                ) : (
                  <b>{v}</b>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
