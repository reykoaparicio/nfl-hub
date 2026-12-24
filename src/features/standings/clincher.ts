export type ClinchTone = 'top' | 'div' | 'in' | 'hunt' | 'out'

export interface ClinchInfo {
  code: string
  short: string
  label: string
  detail: string
  tone: ClinchTone
}

/** ESPN NFL standings clincher codes (note: ESPN uses `*` for #1 seed and `z` for division). */
const MAP: Record<string, Omit<ClinchInfo, 'code'>> = {
  '*': { short: '#1 Seed', label: 'Clinched #1 seed', detail: 'Clinched conference #1 seed (first-round bye & home-field advantage)', tone: 'top' },
  z: { short: 'Div', label: 'Clinched division', detail: 'Clinched division title', tone: 'div' },
  y: { short: 'Wild Card', label: 'Clinched Wild Card', detail: 'Clinched a Wild Card playoff spot', tone: 'in' },
  x: { short: 'Playoffs', label: 'Clinched playoffs', detail: 'Clinched a playoff spot', tone: 'in' },
  e: { short: 'Elim', label: 'Eliminated', detail: 'Eliminated from playoff contention', tone: 'out' },
}

export const HUNT_INFO: ClinchInfo = {
  code: 'hunt',
  short: 'In the hunt',
  label: 'Fighting for playoffs',
  detail: 'Still alive and fighting for a playoff spot',
  tone: 'hunt',
}

export const CLINCH_LEGEND: ClinchInfo[] = [
  { code: '*', ...MAP['*'] },
  { code: 'z', ...MAP.z },
  { code: 'y', ...MAP.y },
  { code: 'x', ...MAP.x },
  HUNT_INFO,
  { code: 'e', ...MAP.e },
]

export function getClinchInfo(code: string): ClinchInfo | null {
  const key = code.trim().toLowerCase()
  if (!key) return null
  const match = MAP[key]
  if (match) return { code: key, ...match }
  return { code: key, short: code.toUpperCase(), label: code.toUpperCase(), detail: code, tone: 'in' }
}
