import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { fetchNews, type Game, type InjuryItem, type NewsItem, type PollRanking, type Standings, type TransactionItem } from '../../api'
import { timeAgo } from '../../lib/format'
import { useLeague } from '../../lib/league'
import Avatar from '../game/Avatar'
import { getClinchInfo } from '../standings/clincher'

const SEVERITY: Record<string, number> = { Out: 0, 'Injured Reserve': 0, Doubtful: 1, Questionable: 2 }

type Category = 'news' | 'injury' | 'move'
const CATEGORY_LABEL: Record<Category, string> = { news: 'News', injury: 'Injury', move: 'Move' }

export const Dot = ({ cat }: { cat: Category }) => (
  <span className={`cat-dot cat-${cat}`} title={CATEGORY_LABEL[cat]} aria-label={CATEGORY_LABEL[cat]} />
)

const newestFirst = <T,>(items: T[], at: (t: T) => string) =>
  [...items].sort((a, b) => new Date(at(b)).getTime() - new Date(at(a)).getTime())

export function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ul className="pulse-list">
      {newestFirst(items, (n) => n.published).map((n) => (
        <li key={n.id}>
          <a href={n.url} target="_blank" rel="noreferrer" className="news">
            {n.image && <img src={n.image} alt="" loading="lazy" />}
            <div>
              <b>{n.headline}</b>
              <small><Dot cat="news" /> {timeAgo(n.published)} ago <span className="src">{n.source}</span></small>
            </div>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** One merged, strictly newest-first feed across news, injuries and transactions. */
export function LatestFeed({ news, injuries, moves, games }: {
  news: NewsItem[]; injuries: InjuryItem[]; moves: TransactionItem[]; games: Game[]
}) {
  const { league } = useLeague()
  const teamIds = useMemo(
    () => new Set(games.flatMap((g) => [g.home.team.id, g.away.team.id])),
    [games],
  )

  const baseRows = useMemo(() => {
    const raw = [
      ...news.map((n) => ({
        at: n.published, cat: 'news' as const, key: `n${n.id}`, href: n.url, to: '',
        img: n.image, headshot: undefined as string | undefined, teamLogo: undefined as string | undefined,
        playerId: '', teamId: n.teamIds[0] ?? '', name: '',
        title: n.headline, sub: '', src: n.source,
      })),
      ...injuries.filter((i) => teamIds.has(i.teamId) && (SEVERITY[i.status] ?? 3) <= 1).map((i, k) => ({
        at: i.date, cat: 'injury' as const, key: `i${k}${i.name}`, href: '', to: i.playerId ? `/player/${i.playerId}` : '',
        img: undefined as string | undefined, headshot: i.headshot, teamLogo: i.teamLogo,
        playerId: i.playerId ?? '', teamId: i.teamId, name: i.name,
        title: `${i.name} (${i.position}) — ${i.status}`,
        sub: [i.teamName, i.detail].filter(Boolean).join(' · '), src: 'ESPN',
      })),
      ...moves.slice(0, 25).map((t, k) => ({
        at: t.date, cat: 'move' as const, key: `m${k}`, href: t.url ?? '', to: '',
        img: undefined as string | undefined, headshot: undefined as string | undefined, teamLogo: t.team.logo || undefined,
        playerId: '', teamId: t.team.id, name: t.team.abbr,
        title: t.text, sub: t.team.abbr, src: 'ESPN',
      })),
    ]
    return newestFirst(raw, (r) => r.at).slice(0, 40)
  }, [news, injuries, moves, teamIds])

  // Fetch deeper team-specific editorial photo pools for every team that needs photos in Latest
  // so multiple injuries/moves from the same team each get a distinct on-field photo.
  const neededTeamIds = useMemo(() => {
    const needCount = new Map<string, number>()
    for (const r of baseRows) {
      if (!r.img && r.teamId) needCount.set(r.teamId, (needCount.get(r.teamId) ?? 0) + 1)
    }
    const coveredCount = new Map<string, number>()
    const seenImgs = new Set<string>()
    for (const n of news) {
      if (!n.image || seenImgs.has(n.image)) continue
      seenImgs.add(n.image)
      for (const tid of n.teamIds) coveredCount.set(tid, (coveredCount.get(tid) ?? 0) + 1)
    }
    const fetchIds: string[] = []
    for (const [tid, count] of needCount.entries()) {
      if ((coveredCount.get(tid) ?? 0) < count) fetchIds.push(tid)
    }
    return fetchIds
  }, [news, baseRows])

  const extraNewsQueries = useQueries({
    queries: neededTeamIds.map((tid) => ({
      queryKey: ['team-news-photos', league, tid],
      queryFn: () => fetchNews(tid, 12, league),
      staleTime: 600_000,
    })),
  })

  // Combine league-wide + per-team editorial articles into player & deduplicated per-team photo pools.
  const { photoByAthlete, photosByTeam } = useMemo(() => {
    const byAthlete = new Map<string, string>()
    const byTeam = new Map<string, string[]>()
    const pushTeamImg = (tid: string, url: string) => {
      const list = byTeam.get(tid) ?? []
      if (!list.includes(url)) {
        list.push(url)
        byTeam.set(tid, list)
      }
    }

    const allArticles: NewsItem[] = [
      ...newestFirst(news, (x) => x.published),
      ...extraNewsQueries.flatMap((q) => q.data ?? []),
    ]
    for (const a of allArticles) {
      if (!a.image) continue
      for (const aid of a.athleteIds) if (!byAthlete.has(aid)) byAthlete.set(aid, a.image)
      for (const tid of a.teamIds) pushTeamImg(tid, a.image)
    }
    extraNewsQueries.forEach((q, idx) => {
      const tid = neededTeamIds[idx]
      if (!tid) return
      for (const a of q.data ?? []) {
        if (a.image) pushTeamImg(tid, a.image)
      }
    })
    return { photoByAthlete: byAthlete, photosByTeam: byTeam }
  }, [news, extraNewsQueries, neededTeamIds])

  // Assign a unique photo to each row so multiple injuries from the same team never repeat the same image.
  const resolvedRows = useMemo(() => {
    const used = new Set<string>()
    for (const r of baseRows) {
      if (r.img) used.add(r.img)
    }
    return baseRows.map((r) => {
      if (r.img) return { ...r, resolvedImg: r.img, isHeadshot: false }
      const athleteImg = r.playerId ? photoByAthlete.get(r.playerId) : undefined
      if (athleteImg && !used.has(athleteImg)) {
        used.add(athleteImg)
        return { ...r, resolvedImg: athleteImg, isHeadshot: false }
      }
      const pool = r.teamId ? (photosByTeam.get(r.teamId) ?? []) : []
      const freshTeamImg = pool.find((url) => !used.has(url))
      if (freshTeamImg) {
        used.add(freshTeamImg)
        return { ...r, resolvedImg: freshTeamImg, isHeadshot: false }
      }
      // If every editorial photo for that team is already used on an earlier item, fall back to the player's own headshot
      if (r.headshot) return { ...r, resolvedImg: r.headshot, isHeadshot: true }
      if (r.teamLogo) return { ...r, resolvedImg: r.teamLogo, isHeadshot: true }
      return { ...r, resolvedImg: undefined, isHeadshot: false }
    })
  }, [baseRows, photoByAthlete, photosByTeam])

  return (
    <ul className="pulse-list">
      {resolvedRows.map((r) => {
        const body = (
          <div className="latest-row">
            {r.resolvedImg && (
              <img
                className={`latest-thumb ${r.isHeadshot ? 'latest-thumb-hs' : ''}`}
                src={r.resolvedImg}
                alt=""
                loading="lazy"
              />
            )}
            <div className="latest-txt">
              <b>{r.cat === 'move' ? <MoveText text={r.title} /> : r.title}</b>
              <small><Dot cat={r.cat} /> {timeAgo(r.at)} ago{r.sub && ` · ${r.sub}`} <span className="src">{r.src}</span></small>
            </div>
          </div>
        )
        return (
          <li key={r.key} className="latest">
            {r.href
              ? <a href={r.href} target="_blank" rel="noreferrer">{body}</a>
              : r.to
                ? <Link to={r.to}>{body}</Link>
                : body}
          </li>
        )
      })}
    </ul>
  )
}


const SEV_COLOR: Record<number, string> = { 0: '#ff6b6d', 1: '#ffcf7a', 2: '#e6e27a', 3: '#8b919b' }

/** Injuries for the teams in the games currently on screen, worst first (or all FBS in CFB mode). */
export function InjuryList({ items, games }: { items: InjuryItem[]; games: Game[] }) {
  const { isCfb } = useLeague()
  const teamIds = new Set(games.flatMap((g) => [g.home.team.id, g.away.team.id]))
  const filtered = isCfb ? items : items.filter((i) => teamIds.has(i.teamId))
  const rows = [...filtered]
    .sort((a, b) => (SEVERITY[a.status] ?? 3) - (SEVERITY[b.status] ?? 3) || b.date.localeCompare(a.date))
    .slice(0, 30)
  if (!rows.length) {
    return (
      <p className="hint">
        {isCfb
          ? 'No active NCAA injury reports published by ESPN right now.'
          : 'No injury reports for the games shown.'}
      </p>
    )
  }
  return (
    <>
      <ul className="pulse-list">
        {rows.map((i, k) => {
          const sev = SEVERITY[i.status] ?? 3
          const content = (
            <>
              <span className="inj-pic">
                <Avatar name={i.name} jersey="" headshot={i.headshot} teamColor={SEV_COLOR[sev]} />
                {i.teamLogo && <img className="inj-tlogo" src={i.teamLogo} alt={i.teamAbbr ?? ''} width={15} height={15} />}
              </span>
              <div className="inj-info">
                <div className="inj-top">
                  <b>{i.name}</b>
                  <span className={`tag s-${sev}`}>{i.status}</span>
                </div>
                <small>{[i.position, i.teamAbbr || i.teamName, i.detail].filter(Boolean).join(' · ')}</small>
              </div>
            </>
          )
          return (
            <li key={k} className="inj">
              {i.playerId
                ? <Link to={`/player/${i.playerId}`} className="inj-link">{content}</Link>
                : <div className="inj-link">{content}</div>}
            </li>
          )
        })}
      </ul>
      {isCfb && (
        <p className="hint" style={{ marginTop: 8, fontSize: '.74rem' }}>
          NCAA schools do not publish mandatory weekly injury reports like the NFL; ESPN lists only formally reported absences.
        </p>
      )}
    </>
  )
}

const MOVE_POS = new Set([
  're-signed', 'signed', 'activated', 'promoted', 'elevated', 'claimed',
  'acquired', 'extended', 'restructured', 'cleared', 'reinstated',
  'hired', 'hiring', 'named', 'exercised', 'tendered', 'designated to return',
  'agreed to terms', 'returned', 'returning', 'return', 'returns',
  'new deal', 'commits', 'committed', 'extension', 'signs',
])

const IR_PHRASES = new Set(['injured reserve', 'reserve/injured'])

const MOVE_RE =
  /\b(re-signed|signed|signs|activated|promoted|elevated|claimed|acquired|extended|extension|new deal|restructured|cleared|reinstated|hiring|hired|named|exercised|tendered|designated to return|agreed to terms|returning|returned|returns|return|commits|committed|decommitted|transfer portal|transfer|nfl draft|waived\/injured|waived|released|cut|suspended|terminated|fired|firing|retired|declined|reverted|demoted|opted out|opts out|opt out|injured reserve|reserve\/injured)\b/gi

function MoveText({ text }: { text: string }) {
  const parts = text.split(MOVE_RE)
  return (
    <>
      {parts.map((part, idx) => {
        if (idx % 2 === 0) return part
        const lower = part.toLowerCase()
        const prev = parts[idx - 1] ?? ''
        // Returning / activated *from* injured reserve is good news — don't color "injured reserve" red.
        if (IR_PHRASES.has(lower) && /\b(?:from|off)\s+$/i.test(prev)) {
          return part
        }
        const cls = MOVE_POS.has(lower) ? 'mv-pos' : 'mv-neg'
        return <span key={idx} className={cls}>{part}</span>
      })}
    </>
  )
}

export function MovesList({ items }: { items: TransactionItem[] }) {
  const { isCfb } = useLeague()
  if (!items.length) {
    return (
      <p className="hint">
        {isCfb ? 'No recent transfer portal or coaching moves right now.' : 'No recent transactions.'}
      </p>
    )
  }
  return (
    <ul className="pulse-list">
      {newestFirst(items, (t) => t.date).slice(0, 20).map((t, k) => {
        const inner = (
          <>
            <Dot cat="move" />
            {t.team.logo ? (
              <img src={t.team.logo} alt={t.team.abbr} width={22} height={22} />
            ) : (
              <span className="mv-badge" aria-hidden="true">CFB</span>
            )}
            <div>
              <MoveText text={t.text} />
              <small>
                {timeAgo(t.date)} ago{t.team.abbr ? ` · ${t.team.abbr}` : ''}
              </small>
            </div>
          </>
        )
        return (
          <li key={k} className="move">
            {t.url ? (
              <a href={t.url} target="_blank" rel="noreferrer" className="move-link">{inner}</a>
            ) : (
              inner
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CfbTop25Mini({ polls }: { polls: PollRanking[] }) {
  const poll =
    polls.find((p) => /playoff rankings/i.test(p.name)) ??
    polls.find((p) => /ap top 25/i.test(p.name)) ??
    polls[0]
  if (!poll || poll.ranks.length === 0) return <p className="hint">Rankings unavailable.</p>
  return (
    <div className="cfb-mini-poll">
      <div className="cfb-mini-head">
        <span>{poll.shortName || poll.name}</span>
        <Link to="/standings" className="linklike">Full polls →</Link>
      </div>
      <ul className="pulse-list">
        {poll.ranks.map((r) => (
          <li key={r.team.id} className={`cfb-mini-row ${r.rank === 12 ? 'cutline' : ''}`}>
            <Link to={`/team/${r.team.id}`} className="cfb-mini-link">
              <span className={`cfb-mini-rk num ${r.rank <= 12 ? 'in' : ''}`}>{r.rank}</span>
              {r.team.logo && <img src={r.team.logo} alt="" width={20} height={20} />}
              <b>{r.team.name}</b>
              <small className="num">{r.record}</small>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const CLINCH_LABEL: Record<string, string> = {
  '*': 'Clinched #1 seed', z: 'Clinched division', y: 'Clinched Wild Card',
  x: 'Clinched playoff berth', e: 'Eliminated',
}

/** ESPN's clincher codes per team, grouped. This is status, not a probability model. */
export function ClinchBoard({ standings }: { standings: Standings }) {
  return (
    <div className="clinch">
      {standings.conferences.map((c) => {
        const rows = c.seeds.filter((r) => r.clincher)
        return (
          <div key={c.name}>
            <h4>{c.name}</h4>
            {rows.length === 0 && <p className="hint">Nothing clinched yet.</p>}
            {Object.keys(CLINCH_LABEL).map((code) => {
              const hit = rows.filter((r) => r.clincher === code)
              const info = getClinchInfo(code)
              return hit.length > 0 && (
                <div key={code} className="clinch-row">
                  <span className={`clinch-badge clinch-${info?.tone ?? 'in'}`}>{info?.short ?? code}</span>
                  <div><small>{CLINCH_LABEL[code]}</small>
                    <div className="chips">{hit.map((r) => (
                      <span key={r.team.id} className="chip"><img src={r.team.logo} alt="" width={16} height={16} />{r.team.abbr}</span>
                    ))}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
