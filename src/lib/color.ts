const LUM_FLOOR = 0.22

/**
 * Team colors can be near-black, which vanish on the dark UI. Lift dark ones toward white
 * in proportion to how dark they are, so navy stays navy-ish and red stays red.
 */
export function readableColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '#9aa0aa'
  const n = parseInt(m[1], 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255
  if (lum >= LUM_FLOOR) return `#${m[1]}`
  const t = ((LUM_FLOOR - lum) / LUM_FLOOR) * 0.6
  const lifted = rgb.map((c) => Math.round(c + (255 - c) * t))
  return `#${lifted.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

export const tint = (hex: string, alpha: number) =>
  `${readableColor(hex)}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`
