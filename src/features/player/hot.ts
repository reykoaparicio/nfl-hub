/** Stat cells worth calling out: big yardage days and any touchdown. `name` is ESPN's stat key. */
export function isHot(name: string | undefined, value: string): boolean {
  const n = parseFloat(value.replace(/,/g, ''))
  if (!name || !Number.isFinite(n)) return false
  if (name.endsWith('Touchdowns')) return n >= 1
  if (name === 'passingYards') return n >= 300
  return (name === 'rushingYards' || name === 'receivingYards') && n >= 100
}
