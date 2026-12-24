export const SITE = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl'
export const V2 = 'https://site.api.espn.com/apis/v2/sports/football/nfl'

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function get(url: string): Promise<any> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${url}`)
  return res.json()
}
