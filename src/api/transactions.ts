/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { get, siteBase } from './client.ts'
import { pickDarkLogo, toDarkLogoUrl } from './mappers.ts'
import type { TransactionItem } from './types.ts'

const CFB_MOVE_RE =
  /\b(transfer|portal|commit|commits|committed|decommit|decommits|sign|signs|signed|hiring|hire|hires|hired|firing|fire|fires|fired|new deal|extension|contract|head coach|offensive coordinator|defensive coordinator|coordinator|enter\w* (?:the )?(?:\d{4} )?nfl draft|declares? for|opt(?:s|ing)? out|returning|returns to|flip|flips|flipped|dismissed|part(?:s|ing) ways)\b/i

const CFB_NOISE_RE = /\b(rankings|mock draft|top 50|top 100|power rankings|protect college sports act|senate|congress)\b/i

export async function fetchTransactions(league: LeagueId = getActiveLeague()): Promise<TransactionItem[]> {
  if (league === 'cfb') {
    // ESPN has no `/college-football/transactions` feed; surface live Transfer Portal, Coaching & Draft moves from CFB news.
    const j = await get(`${siteBase('cfb')}/news?limit=50`)
    const arts: any[] = j.articles ?? []
    const matched = arts.filter((a) => {
      const h = String(a.headline ?? '')
      const d = String(a.description ?? '')
      return CFB_MOVE_RE.test(`${h} ${d}`) && !CFB_NOISE_RE.test(h)
    })
    return matched.map((a: any): TransactionItem => {
      const teamCat = (a.categories ?? []).find((c: any) => c.type === 'team' && (c.teamId || c.team?.id))
      const tid = teamCat ? String(teamCat.teamId ?? teamCat.team?.id ?? '') : ''
      const abbr = String(teamCat?.team?.abbreviation ?? teamCat?.description ?? '')
      const logo = tid ? toDarkLogoUrl(`https://a.espncdn.com/i/teamlogos/ncaa/500/${tid}.png`) : ''
      return {
        date: a.published ?? '',
        text: a.headline ?? '',
        team: { id: tid, abbr, logo },
        url: a.links?.web?.href ?? '',
      }
    })
  }

  const j = await get(`${siteBase(league)}/transactions`)
  return (j.transactions ?? []).map((t: any) => ({
    date: t.date,
    text: t.description,
    team: {
      id: String(t.team?.id ?? ''),
      abbr: t.team?.abbreviation ?? '',
      logo: pickDarkLogo(t.team),
    },
  }))
}
