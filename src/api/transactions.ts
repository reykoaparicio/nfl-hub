/* eslint-disable @typescript-eslint/no-explicit-any */
import { getActiveLeague, type LeagueId } from '../lib/league.ts'
import { get, siteBase } from './client.ts'
import { pickDarkLogo } from './mappers.ts'
import type { TransactionItem } from './types.ts'

export async function fetchTransactions(league: LeagueId = getActiveLeague()): Promise<TransactionItem[]> {
  if (league === 'cfb') return []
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
