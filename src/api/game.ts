/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { get, siteBase } from './client.ts'
import { mapGame, pickDarkLogo, toDarkLogoUrl } from './mappers.ts'
import type {
  Drive,
  GameDetail,
  GamePreviewData,
  LastGameItem,
  PlayerCategory,
  PlayerTable,
  PreviewInjury,
  PreviewLeader,
  PreviewLeaderRow,
  ScoringPlay,
  TeamStatLine,
} from './types.ts'

const PLAYER_CATEGORIES: PlayerCategory[] = ['passing', 'rushing', 'receiving', 'defensive']
const CATEGORY_TITLE: Record<PlayerCategory, string> = {
  passing: 'Passing', rushing: 'Rushing', receiving: 'Receiving', defensive: 'Defense',
}

/** "33:05" → seconds, "24/33" or "5-12" → first number, "6.2" → 6.2; null if none. */
function toNumber(display: string, value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const clock = display.match(/^(\d+):(\d{2})$/)
  if (clock) return Number(clock[1]) * 60 + Number(clock[2])
  const n = parseFloat(display)
  return Number.isFinite(n) ? n : null
}

/** Positions aren't in the box score, so look them up from the team rosters (best effort). */
async function rosterPositions(teamId: string, league: LeagueId): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  try {
    const j = await get(`${siteBase(league)}/teams/${teamId}/roster`)
    for (const group of j.athletes ?? [])
      for (const a of group.items ?? []) out.set(String(a.id), a.position?.abbreviation ?? '')
  } catch { /* positions are cosmetic; the box score still renders without them */ }
  return out
}

export async function fetchGame(id: string, league: LeagueId = getActiveLeague()): Promise<GameDetail> {
  const j = await get(`${siteBase(league)}/summary?event=${id}`)
  const positions = new Map<string, string>()
  const rosterJobs = (j.boxscore?.players ?? []).map((t: any) =>
    rosterPositions(t.team.id, league).then((m) => m.forEach((v, k) => positions.set(k, v))))
  const comp = j.header.competitions[0]
  const game = mapGame({ id, date: comp.date, status: comp.status, competitions: [comp] })

  const boxFor = (teamId: string) => (j.boxscore?.teams ?? []).find((t: any) => t.team.id === teamId)
  const awayBox = boxFor(game.away.team.id)
  const homeBox = boxFor(game.home.team.id)
  const homeByName = new Map<string, any>((homeBox?.statistics ?? []).map((st: any) => [st.name, st]))
  const seen = new Set<string>()
  const stats: TeamStatLine[] = (awayBox?.statistics ?? [])
    .filter((st: any) => !seen.has(st.name) && seen.add(st.name)) // ESPN repeats some stats (e.g. interceptions)
    .map((st: any): TeamStatLine => {
      const h = homeByName.get(st.name)
      return {
        name: st.name,
        label: st.label,
        away: st.displayValue,
        home: h?.displayValue ?? '–',
        awayValue: toNumber(st.displayValue, st.value),
        homeValue: h ? toNumber(h.displayValue, h.value) : null,
      }
    })

  const scoring: ScoringPlay[] = (j.scoringPlays ?? []).map((p: any) => ({
    id: p.id,
    teamAbbr: p.team.abbreviation,
    teamLogo: toDarkLogoUrl(p.team.logo),
    type: p.type.text,
    text: p.text,
    period: p.period.number,
    clock: p.clock.displayValue,
    away: p.awayScore,
    home: p.homeScore,
  }))

  await Promise.all(rosterJobs)
  const players: PlayerTable[] = (j.boxscore?.players ?? []).flatMap((t: any) =>
    t.statistics
      .filter((cat: any) => PLAYER_CATEGORIES.includes(cat.name))
      .map((cat: any): PlayerTable => ({
        category: cat.name,
        title: CATEGORY_TITLE[cat.name as PlayerCategory],
        teamId: t.team.id,
        teamAbbr: t.team.abbreviation,
        labels: cat.labels,
        rows: cat.athletes.map((a: any) => ({
          id: String(a.athlete.id),
          name: a.athlete.displayName,
          jersey: a.athlete.jersey ?? '',
          position: positions.get(String(a.athlete.id)) ?? '',
          headshot: resolveActiveHeadshot(String(a.athlete.id), a.athlete.headshot?.href),
          stats: a.stats,
        })),
      })),
  )

  const rawDrives = [...(j.drives?.previous ?? []), ...(j.drives?.current ? [j.drives.current] : [])]
  const drives: Drive[] = rawDrives.map((d: any) => ({
    id: d.id,
    teamAbbr: d.team?.abbreviation ?? '',
    teamLogo: pickDarkLogo(d.team),
    summary: d.description ?? '',
    result: d.displayResult ?? d.result ?? '',
    plays: (d.plays ?? []).map((p: any) => {
      const yds = Number(p.statYardage ?? 0)
      const typeText = `${p.type?.text ?? ''} ${p.text ?? ''}`
      const isSpecial = /\b(punt|kickoff|kicks \d+ yards)\b/i.test(typeText)
      const downText = p.start?.downDistanceText ?? ''
      return {
        id: p.id,
        driveId: d.id,
        teamId: d.team?.id ?? '',
        period: p.period?.number ?? 0,
        clock: p.clock?.displayValue ?? '',
        down: downText,
        text: p.text ?? '',
        yards: Number.isFinite(yds) ? yds : 0,
        scoring: !!p.scoringPlay,
        turnover: !!p.isTurnover,
        redZone: (p.start?.yardsToEndzone ?? 99) <= 20,
        bigPlay: !isSpecial && Number.isFinite(yds) && yds >= 20,
        fourthDown: p.start?.down === 4 || /^4th\b/i.test(downText),
      }
    }),
  }))

  // Enrich live game situation from current drive's latest play when header omits field position.
  if (game.state === 'in' && j.drives?.current) {
    const cur = j.drives.current
    const last = cur.plays?.[cur.plays.length - 1]
    const pos = last?.end ?? last?.start
    const yte = typeof pos?.yardsToEndzone === 'number' ? pos.yardsToEndzone : game.situation?.yardsToEndzone
    const possId = game.situation?.possessionTeamId ?? cur.team?.id
    const dd = game.situation?.downDistance || pos?.downDistanceText || last?.start?.downDistanceText || ''
    if (possId || dd || yte != null) {
      game.situation = {
        downDistance: dd,
        possessionTeamId: possId,
        redZone: game.situation?.redZone ?? (yte != null && yte <= 20),
        down: game.situation?.down ?? (typeof pos?.down === 'number' ? pos.down : undefined),
        distance: game.situation?.distance ?? (typeof pos?.distance === 'number' ? pos.distance : undefined),
        yardsToEndzone: yte,
        spotText: game.situation?.spotText || pos?.possessionText || '',
      }
    }
  }

  // Pre-game odds live on the summary's pickcenter when the scoreboard has none.
  const pick = j.pickcenter?.[0]
  if (!game.odds && pick?.details) game.odds = { details: pick.details, overUnder: pick.overUnder }

  // Build rich pre-game preview data (ESPN predictor, season leaders, injury report, last 5, venue/weather).
  const seasonYear = Number(j.header?.season?.year) || new Date().getFullYear()
  const awayId = game.away.team.id
  const homeId = game.home.team.id

  const awayPct = Number(j.predictor?.awayTeam?.gameProjection)
  const homePct = Number(j.predictor?.homeTeam?.gameProjection)
  const predictor = Number.isFinite(awayPct) && Number.isFinite(homePct) && awayPct + homePct > 0
    ? { awayPct, homePct }
    : undefined

  const vRaw = j.gameInfo?.venue
  const venue = vRaw?.fullName
    ? {
        name: vRaw.fullName,
        city: [vRaw.address?.city, vRaw.address?.state].filter(Boolean).join(', '),
        grass: typeof vRaw.grass === 'boolean' ? vRaw.grass : undefined,
        image: vRaw.images?.[0]?.href,
      }
    : undefined

  const wRaw = j.gameInfo?.weather
  const weather = typeof wRaw?.temperature === 'number'
    ? {
        temp: Math.round(wRaw.temperature),
        gust: typeof wRaw.gust === 'number' ? Math.round(wRaw.gust) : undefined,
        precip: typeof wRaw.precipitation === 'number' ? Math.round(wRaw.precipitation) : undefined,
      }
    : undefined

  const PREVIEW_CATS: { key: string; title: string }[] = [
    { key: 'passingYards', title: 'Passing Leader' },
    { key: 'rushingYards', title: 'Rushing Leader' },
    { key: 'receivingYards', title: 'Receiving Leader' },
    { key: 'sacks', title: 'Sacks Leader' },
    { key: 'totalTackles', title: 'Tackles Leader' },
  ]
  const mapPreviewLeader = (teamId: string, catKey: string): PreviewLeader | undefined => {
    const teamBlock = (j.leaders ?? []).find((t: any) => String(t.team?.id) === teamId)
    const cat = (teamBlock?.leaders ?? []).find((c: any) => c.name === catKey)
    const top = cat?.leaders?.[0]
    const a = top?.athlete
    if (!a?.id) return undefined
    return {
      id: String(a.id),
      name: a.displayName ?? a.shortName ?? '',
      jersey: a.jersey ?? '',
      position: a.position?.abbreviation ?? '',
      headshot: resolveActiveHeadshot(String(a.id), a.headshot?.href),
      line: String(top.displayValue ?? ''),
    }
  }
  const leaders: PreviewLeaderRow[] = PREVIEW_CATS.map(({ key, title }) => ({
    category: key,
    title,
    away: mapPreviewLeader(awayId, key),
    home: mapPreviewLeader(homeId, key),
  })).filter((r) => Boolean(r.away || r.home))

  const mapInj = (teamId: string): PreviewInjury[] => {
    const block = (j.injuries ?? []).find((t: any) => String(t.team?.id) === teamId)
    return (block?.injuries ?? []).map((x: any): PreviewInjury => ({
      id: String(x.athlete?.id ?? ''),
      name: x.athlete?.displayName ?? x.athlete?.shortName ?? '',
      position: x.athlete?.position?.abbreviation ?? '',
      headshot: resolveActiveHeadshot(x.athlete?.id ? String(x.athlete.id) : undefined, x.athlete?.headshot?.href),
      status: x.status ?? '',
      detail: x.details?.type ?? x.shortComment ?? x.longComment ?? '',
    })).filter((x: PreviewInjury) => Boolean(x.name))
  }

  const mapLast5 = (teamId: string): LastGameItem[] => {
    const block = (j.lastFiveGames ?? []).find((t: any) => String(t.team?.id) === teamId)
    return (block?.events ?? []).slice(0, 5).map((e: any): LastGameItem => ({
      id: String(e.id ?? ''),
      week: Number(e.week ?? 0),
      atVs: e.atVs ?? 'vs',
      oppAbbr: e.opponent?.abbreviation ?? e.opponent?.displayName ?? '',
      oppLogo: pickDarkLogo(e.opponent) || undefined,
      score: e.score ?? '',
      result: e.gameResult === 'W' || e.gameResult === 'L' || e.gameResult === 'T' ? e.gameResult : '',
    }))
  }

  const preview: GamePreviewData = {
    seasonYear,
    predictor,
    venue,
    weather,
    leaders,
    injuries: { away: mapInj(awayId), home: mapInj(homeId) },
    lastFive: { away: mapLast5(awayId), home: mapLast5(homeId) },
  }

  return { game, stats, scoring, players, drives, preview }
}
