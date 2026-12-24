/* eslint-disable @typescript-eslint/no-explicit-any */
import { SITE, get } from './client.ts'
import type { TransactionItem } from './types.ts'

export async function fetchTransactions(): Promise<TransactionItem[]> {
  const j = await get(`${SITE}/transactions`)
  return (j.transactions ?? []).map((t: any) => ({
    date: t.date,
    text: t.description,
    team: {
      id: String(t.team?.id ?? ''),
      abbr: t.team?.abbreviation ?? '',
      logo: t.team?.logos?.[0]?.href ?? '',
    },
  }))
}
