/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { resolveActiveHeadshot } from './activePhotoFallbacks.ts'
import { coreBase, get, siteBase } from './client.ts'
import { mapGame, mapTeam } from './mappers.ts'
import type { LineupStarter, Roster, RosterGroup, RosterPlayer, Schedule, TeamLineup } from './types.ts'

/**
 * Team profile + schedule come from one request. ESPN's dedicated `/teams/{id}` endpoint sends no
 * CORS headers, so browsers can't call it; the schedule response carries the same identity fields.
 */
export async function fetchSchedule(id: string, league: LeagueId = getActiveLeague()): Promise<Schedule> {
  const j = await get(`${siteBase(league)}/teams/${id}/schedule`)
  const items = (j.events ?? []).map((e: any) => ({
    week: e.week?.number ?? 0,
    seasonType: e.seasonType?.type ?? 2,
    game: mapGame(e),
  }))
  const t = j.team
  return {
    byeWeek: j.byeWeek,
    items,
    profile: {
      team: mapTeam(t),
      location: t.location,
      nickname: t.name,
      record: t.recordSummary ?? '',
      standingSummary: t.standingSummary ?? '',
      venue: items.find((i: any) => i.game.home.team.id === id)?.game.venue ?? '',
    },
  }
}

const GROUP_NAMES: Record<string, string> = {
  offense: 'Offense', defense: 'Defense', specialTeam: 'Special Teams',
  injuredReserveOrOut: 'Injured Reserve', practiceSquad: 'Practice Squad',
}

export async function fetchRoster(id: string, league: LeagueId = getActiveLeague()): Promise<Roster> {
  const j = await get(`${siteBase(league)}/teams/${id}/roster`)
  const groups: RosterGroup[] = (j.athletes ?? [])
    .filter((g: any) => g.items?.length)
    .map((g: any) => ({
      id: g.position,
      name: GROUP_NAMES[g.position] ?? g.position,
      players: g.items.map((a: any) => ({
        id: String(a.id),
        name: a.displayName ?? a.fullName,
        jersey: a.jersey ?? '',
        position: a.position?.abbreviation ?? '',
        headshot: resolveActiveHeadshot(String(a.id), a.headshot?.href),
        age: a.age,
        height: a.displayHeight ?? '',
        weight: a.displayWeight ?? '',
        experience: a.experience?.years,
        college: a.college?.name ?? '',
      })),
    }))
  const c = j.coach?.[0]
  return { groups, coach: c ? `${c.firstName} ${c.lastName}` : undefined }
}

const CORE_DEPTH_URL = (seasonYear: number, teamId: string, league: LeagueId) =>
  `${coreBase(league)}/seasons/${seasonYear}/teams/${teamId}/depthcharts`

const OFFENSE_ORDER = ['qb', 'rb', 'fb', 'wr', 'te', 'lt', 'lg', 'c', 'rg', 'rt']
const DEFENSE_ORDER = ['lde', 'ldt', 'nt', 'dt', 'rdt', 'rde', 'wlb', 'slb', 'mlb', 'lilb', 'rilb', 'olb', 'lcb', 'rcb', 'nb', 'fs', 'ss']
const SPECIAL_ORDER = ['pk', 'p', 'kr', 'pr', 'ls', 'h']

function parseAthleteId(ref?: string): string {
  const m = ref?.match(/athletes\/(\d+)/)
  return m ? m[1] : ''
}

function buildStarter(
  slot: string,
  label: string,
  id: string,
  byId: Map<string, RosterPlayer>,
  backupId?: string,
): LineupStarter | null {
  const p = byId.get(id)
  if (!p) return null
  const backup = backupId ? byId.get(backupId)?.name : undefined
  return {
    slot,
    label,
    id: p.id,
    name: p.name,
    jersey: p.jersey,
    position: p.position || slot,
    headshot: p.headshot,
    backupName: backup,
  }
}

/**
 * Fetches live official NFL depth charts (CORS-enabled ESPN Core API) joined with the team roster
 * so every projected starter has headshot, jersey number, position, and backup name.
 */
export async function fetchTeamDepthChart(
  teamId: string,
  seasonYear: number,
  league: LeagueId = getActiveLeague(),
): Promise<TeamLineup> {
  const [roster, dcRaw] = await Promise.all([
    fetchRoster(teamId, league),
    get(CORE_DEPTH_URL(seasonYear, teamId, league)).catch(() => null),
  ])

  const byId = new Map<string, RosterPlayer>()
  for (const g of roster.groups) {
    for (const p of g.players) {
      if (!byId.has(p.id)) byId.set(p.id, p)
    }
  }

  const items: any[] = dcRaw?.items ?? []
  const offUnit = items.find((u) => u.positions?.qb || /wr|te|offense/i.test(u.name ?? ''))
  const defUnit = items.find((u) => u.positions?.lcb || u.positions?.fs || /base|defense|3-4|4-3/i.test(u.name ?? ''))
  const stUnit = items.find((u) => u.positions?.pk || /special/i.test(u.name ?? ''))

  const extractUnit = (unit: any, order: string[], isOffense = false): LineupStarter[] => {
    if (!unit?.positions) return []
    const out: LineupStarter[] = []
    const usedIds = new Set<string>()
    const keys = [
      ...order.filter((k) => unit.positions[k]),
      ...Object.keys(unit.positions).filter((k) => !order.includes(k)),
    ]

    for (const key of keys) {
      const posObj = unit.positions[key]
      const label = posObj?.position?.displayName ?? posObj?.position?.name ?? key.toUpperCase()
      const abbr = (posObj?.position?.abbreviation ?? key).toUpperCase()
      const athletes: any[] = posObj?.athletes ?? []
      if (athletes.length === 0) continue

      // On ESPN's depth chart, multiple starting WR spots (WR1/WR2/WR3) share the `wr` key with distinct `slot` numbers.
      if (isOffense && key === 'wr') {
        const bySlot = new Map<number, any[]>()
        for (const a of athletes) {
          const s = Number(a.slot ?? 0)
          const arr = bySlot.get(s) ?? []
          arr.push(a)
          bySlot.set(s, arr)
        }
        const slotGroups = [...bySlot.entries()].sort((a, b) => a[0] - b[0]).slice(0, 3)
        slotGroups.forEach(([, list], idx) => {
          list.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
          const primaryId = parseAthleteId(list[0]?.athlete?.$ref)
          const backupId = parseAthleteId(list[1]?.athlete?.$ref)
          if (!primaryId || usedIds.has(primaryId)) return
          const st = buildStarter(`WR${idx + 1}`, `Wide Receiver ${idx + 1}`, primaryId, byId, backupId)
          if (st) {
            usedIds.add(primaryId)
            out.push(st)
          }
        })
        continue
      }

      const sorted = [...athletes].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
      const primaryId = parseAthleteId(sorted[0]?.athlete?.$ref)
      const backupId = parseAthleteId(sorted[1]?.athlete?.$ref)
      if (!primaryId || usedIds.has(primaryId)) continue
      const st = buildStarter(abbr, label, primaryId, byId, backupId)
      if (st) {
        usedIds.add(primaryId)
        out.push(st)
      }
    }
    return out
  }

  let offense = extractUnit(offUnit, OFFENSE_ORDER, true)
  let defense = extractUnit(defUnit, DEFENSE_ORDER)
  const special = extractUnit(stUnit, SPECIAL_ORDER)

  // Graceful fallback to roster grouping if depth chart is unavailable (e.g. early offseason)
  if (offense.length === 0) {
    const offGroup = roster.groups.find((g) => g.id === 'offense')?.players ?? []
    const wantOff = ['QB', 'RB', 'WR', 'WR', 'WR', 'TE', 'OT', 'G', 'C', 'G', 'OT']
    const used = new Set<string>()
    for (const pos of wantOff) {
      const hit = offGroup.find((p) => p.position === pos && !used.has(p.id))
      if (hit) {
        used.add(hit.id)
        offense.push({ slot: hit.position, label: hit.position, id: hit.id, name: hit.name, jersey: hit.jersey, position: hit.position, headshot: hit.headshot })
      }
    }
  }
  if (defense.length === 0) {
    const defGroup = roster.groups.find((g) => g.id === 'defense')?.players ?? []
    defense = defGroup.slice(0, 11).map((p) => ({
      slot: p.position, label: p.position, id: p.id, name: p.name, jersey: p.jersey, position: p.position, headshot: p.headshot,
    }))
  }

  return {
    offenseName: offUnit?.name ?? 'Projected Offense',
    defenseName: defUnit?.name ?? 'Projected Defense',
    offense: offense.slice(0, 11),
    defense: defense.slice(0, 11),
    special: special.slice(0, 6),
  }
}
