import type { ConfBracket } from '../features/bracket/bracketStore'
import type { StandingRow } from '../api'

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export function formatExportStamp(weekLabel?: string): string {
  const monthYear = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  const cleanWeek = weekLabel?.trim()
  return cleanWeek ? `${cleanWeek} · ${monthYear}` : monthYear
}

function drawStampPill(ctx: CanvasRenderingContext2D, rightX: number, topY: number, text: string) {
  ctx.font = '700 13px Inter, system-ui, sans-serif'
  const tw = ctx.measureText(text).width
  const pw = tw + 24
  const ph = 28
  roundRect(ctx, rightX - pw, topY, pw, ph, 14)
  ctx.fillStyle = '#0e1013cc'
  ctx.fill()
  ctx.strokeStyle = '#2ee59d55'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.textAlign = 'right'
  ctx.fillStyle = '#aef6d8'
  ctx.fillText(text, rightX - 12, topY + 19)
}

export interface CompareExportInput {
  league?: 'nfl' | 'cfb'
  nameA: string
  subA: string
  colorA: string
  winsA: number
  nameB: string
  subB: string
  colorB: string
  winsB: number
  eyebrow: string
  headline: string
  stamp?: string
  rows: {
    label: string
    valA: string
    valB: string
    numA: number | null
    numB: number | null
    leadA: boolean
    leadB: boolean
    lowerBetter?: boolean
  }[]
}

export function exportComparePng(data: CompareExportInput) {
  const isCfb = data.league === 'cfb'
  const brandAccent = isCfb ? '#f5b335' : '#2ee59d'
  const W = 1200
  const H = Math.max(660, 290 + data.rows.length * 70)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background
  ctx.fillStyle = '#0e1013'
  ctx.fillRect(0, 0, W, H)

  const gradA = ctx.createRadialGradient(140, 140, 10, 140, 140, 420)
  gradA.addColorStop(0, `${data.colorA}44`)
  gradA.addColorStop(1, 'transparent')
  ctx.fillStyle = gradA
  ctx.fillRect(0, 0, W, H)

  const gradB = ctx.createRadialGradient(W - 140, 140, 10, W - 140, 140, 420)
  gradB.addColorStop(0, `${data.colorB}44`)
  gradB.addColorStop(1, 'transparent')
  ctx.fillStyle = gradB
  ctx.fillRect(0, 0, W, H)

  // Outer card frame
  roundRect(ctx, 28, 28, W - 56, H - 56, 22)
  ctx.fillStyle = '#14171de0'
  ctx.fill()
  ctx.strokeStyle = '#262a31'
  ctx.lineWidth = 2
  ctx.stroke()

  // Brand top-left
  ctx.font = '800 22px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.textAlign = 'left'
  const prefix = isCfb ? 'CFB' : 'NFL'
  ctx.fillText(prefix, 60, 74)
  const nflW = ctx.measureText(prefix).width
  ctx.fillStyle = brandAccent
  ctx.fillText('Hub', 60 + nflW, 74)

  // Metadata stamp top-right (e.g. Week 16 · Dec 2026)
  drawStampPill(ctx, W - 56, 52, formatExportStamp(data.stamp))

  // Eyebrow + headline
  ctx.textAlign = 'center'
  ctx.font = '800 14px Inter, system-ui, sans-serif'
  ctx.fillStyle = brandAccent
  ctx.fillText(data.eyebrow.toUpperCase(), W / 2, 74)

  ctx.font = '800 34px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(data.headline, W / 2, 118)

  // Left & right player headers
  ctx.textAlign = 'left'
  ctx.font = '800 28px Inter, system-ui, sans-serif'
  ctx.fillStyle = data.colorA
  ctx.fillText(data.nameA, 64, 178)
  ctx.font = '600 16px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText(`${data.subA} · ${data.winsA} won`, 64, 204)

  ctx.textAlign = 'right'
  ctx.font = '800 28px Inter, system-ui, sans-serif'
  ctx.fillStyle = data.colorB
  ctx.fillText(data.nameB, W - 64, 178)
  ctx.font = '600 16px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText(`${data.winsB} won · ${data.subB}`, W - 64, 204)

  // Center score pill
  roundRect(ctx, W / 2 - 58, 152, 116, 44, 22)
  ctx.fillStyle = '#0e1013'
  ctx.fill()
  ctx.strokeStyle = '#343a44'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.font = '900 22px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(`${data.winsA} – ${data.winsB}`, W / 2, 182)

  // Stat rows
  let y = 248
  const barX = 64
  const barW = W - 128

  for (const r of data.rows) {
    roundRect(ctx, barX - 10, y - 24, barW + 20, 56, 12)
    ctx.fillStyle = '#181c24'
    ctx.fill()
    ctx.strokeStyle = '#262a31'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.font = `${r.leadA ? '800' : '600'} 20px Inter, system-ui, sans-serif`
    ctx.fillStyle = r.leadA ? '#2ee59d' : '#eef0f3'
    ctx.fillText(r.valA, barX + 6, y)

    ctx.textAlign = 'center'
    ctx.font = '700 14px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#8b919b'
    ctx.fillText(r.label.toUpperCase(), W / 2, y - 2)

    ctx.textAlign = 'right'
    ctx.font = `${r.leadB ? '800' : '600'} 20px Inter, system-ui, sans-serif`
    ctx.fillStyle = r.leadB ? '#2ee59d' : '#eef0f3'
    ctx.fillText(r.valB, barX + barW - 6, y)

    // Tug bar (invert weights for lower-is-better stats like INT / FUM / SACKED)
    const by = y + 12
    const bh = 8
    const valid = r.numA != null && r.numB != null && r.numA >= 0 && r.numB >= 0
    const effA = valid ? (r.lowerBetter ? (r.numB ?? 0) + 0.5 : (r.numA ?? 0)) : 0
    const effB = valid ? (r.lowerBetter ? (r.numA ?? 0) + 0.5 : (r.numB ?? 0)) : 0
    const total = effA + effB
    if (total > 0) {
      const usable = barW - 6
      const wA = Math.min(usable - 8, Math.max(8, (effA / total) * usable))
      const wB = usable - wA
      roundRect(ctx, barX + 2, by, wA, bh, 4)
      ctx.fillStyle = data.colorA
      ctx.globalAlpha = r.leadB ? 0.3 : 1
      ctx.fill()

      roundRect(ctx, barX + 6 + wA, by, wB, bh, 4)
      ctx.fillStyle = data.colorB
      ctx.globalAlpha = r.leadA ? 0.3 : 1
      ctx.fill()
      ctx.globalAlpha = 1
    } else {
      roundRect(ctx, barX + 2, by, barW - 4, bh, 4)
      ctx.fillStyle = '#262a31'
      ctx.fill()
    }

    y += 68
  }

  const slug = `${data.nameA}-vs-${data.nameB}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  triggerDownload(canvas, `${isCfb ? 'cfbhub' : 'nflhub'}-${slug}.png`)
}

export function exportBracketPng(
  afc: ConfBracket,
  nfc: ConfBracket,
  sbChamp: StandingRow | null,
  weekLabel?: string,
) {
  const W = 1280
  const H = 740
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#0e1013'
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 520)
  glow.addColorStop(0, '#2ee59d1a')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Header
  ctx.font = '800 24px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.textAlign = 'left'
  ctx.fillText('NFL', 48, 56)
  ctx.fillStyle = '#2ee59d'
  ctx.fillText('Hub', 48 + ctx.measureText('NFL').width, 56)

  // Metadata stamp top-right (e.g. Week 16 · Dec 2026)
  drawStampPill(ctx, W - 48, 34, formatExportStamp(weekLabel))

  ctx.textAlign = 'center'
  ctx.font = '800 28px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText('NFL PLAYOFF BRACKET', W / 2, 56)

  const drawBox = (x: number, y: number, w: number, top: StandingRow | null, bot: StandingRow | null, winnerId: string | null) => {
    roundRect(ctx, x, y, w, 68, 10)
    ctx.fillStyle = '#161a22'
    ctx.fill()
    ctx.strokeStyle = '#2a303c'
    ctx.lineWidth = 1.5
    ctx.stroke()

    const line = (r: StandingRow | null, ly: number) => {
      const picked = Boolean(r && winnerId === r.team.id)
      if (picked) {
        roundRect(ctx, x + 4, ly - 18, w - 8, 26, 6)
        ctx.fillStyle = '#123d2b'
        ctx.fill()
      }
      ctx.textAlign = 'left'
      ctx.font = `${picked ? '800' : '600'} 14px Inter, system-ui, sans-serif`
      ctx.fillStyle = r ? (picked ? '#2ee59d' : '#eef0f3') : '#5d6470'
      const rec = r ? `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}` : ''
      const seedPrefix = r?.seed != null ? `#${r.seed} ` : ''
      const label = r ? `${seedPrefix}${r.team.abbr} (${rec})` : 'TBD'
      ctx.fillText(label, x + 12, ly)
    }
    line(top, y + 24)
    line(bot, y + 54)
  }

  // AFC (left -> center)
  ctx.textAlign = 'left'
  ctx.font = '800 15px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText('AFC · WILD CARD', 48, 110)
  ctx.fillText('DIVISIONAL', 238, 110)
  ctx.fillText('AFC CHAMP', 428, 110)

  afc.wildCard.forEach((m, i) => drawBox(48, 140 + i * 185, 166, m.top, m.bottom, m.winnerId))
  afc.divisional.forEach((m, i) => drawBox(238, 210 + i * 240, 166, m.top, m.bottom, m.winnerId))
  drawBox(428, 330, 166, afc.championship.top, afc.championship.bottom, afc.championship.winnerId)

  // NFC (right -> center)
  ctx.textAlign = 'right'
  ctx.fillText('NFC · WILD CARD', W - 48, 110)
  ctx.fillText('DIVISIONAL', W - 238, 110)
  ctx.fillText('NFC CHAMP', W - 428, 110)

  nfc.wildCard.forEach((m, i) => drawBox(W - 48 - 166, 140 + i * 185, 166, m.top, m.bottom, m.winnerId))
  nfc.divisional.forEach((m, i) => drawBox(W - 238 - 166, 210 + i * 240, 166, m.top, m.bottom, m.winnerId))
  drawBox(W - 428 - 166, 330, 166, nfc.championship.top, nfc.championship.bottom, nfc.championship.winnerId)

  // Center Super Bowl Box
  roundRect(ctx, W / 2 - 110, 520, 220, 152, 16)
  ctx.fillStyle = '#181d26'
  ctx.fill()
  ctx.strokeStyle = '#2ee59d88'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#2ee59d'
  ctx.fillText('SUPER BOWL CHAMPION', W / 2, 552)

  ctx.font = '900 22px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(sbChamp ? sbChamp.team.name : 'Pick your winner', W / 2, 604)

  ctx.font = '600 14px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  const vsLine = `${afc.champion?.team.abbr ?? 'AFC'} vs ${nfc.champion?.team.abbr ?? 'NFC'}`
  ctx.fillText(vsLine, W / 2, 642)

  triggerDownload(canvas, 'nflhub-playoff-bracket.png')
}

export interface SeasonSlabExportInput {
  league?: 'nfl' | 'cfb'
  playerName: string
  posTitle: string
  posId: string
  teamName: string
  teamAbbr: string
  teamColor: string
  record: string
  playoffFinish: string
  tierLabel: string
  score: number
  nflRank: number
  allTimeRank: number
  ovr: number
  awards: string[]
  stats: { label: string; value: string }[]
  traits: { short: string; label: string; score: number; source: string }[]
  bestTraitLabel: string
  weakTraitLabel: string
}

export function exportSeasonSlabPng(d: SeasonSlabExportInput) {
  const isCfb = d.league === 'cfb'
  const W = 900
  const H = 1220
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Acrylic slab backdrop
  ctx.fillStyle = '#090b0f'
  ctx.fillRect(0, 0, W, H)

  const gTop = ctx.createRadialGradient(W * 0.25, 180, 20, W * 0.25, 180, 520)
  gTop.addColorStop(0, `${d.teamColor}55`)
  gTop.addColorStop(1, 'transparent')
  ctx.fillStyle = gTop
  ctx.fillRect(0, 0, W, H)

  const gGold = ctx.createRadialGradient(W * 0.82, 420, 10, W * 0.82, 420, 480)
  gGold.addColorStop(0, '#f5c54238')
  gGold.addColorStop(1, 'transparent')
  ctx.fillStyle = gGold
  ctx.fillRect(0, 0, W, H)

  // Outer graded acrylic rim
  roundRect(ctx, 26, 26, W - 52, H - 52, 34)
  ctx.fillStyle = '#12151ce8'
  ctx.fill()
  ctx.strokeStyle = '#f5c54299'
  ctx.lineWidth = 3
  ctx.stroke()

  // Inner metallic border
  roundRect(ctx, 44, 44, W - 88, H - 88, 24)
  ctx.strokeStyle = '#ffffff1e'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // PSA-style top graded label box
  roundRect(ctx, 68, 70, W - 136, 134, 16)
  ctx.fillStyle = '#0b0e13'
  ctx.fill()
  ctx.strokeStyle = '#f5c54288'
  ctx.lineWidth = 2
  ctx.stroke()

  // Left slab label copy
  ctx.textAlign = 'left'
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#f5c542'
  ctx.fillText(`${isCfb ? 'COLLEGE HALL ARCHIVES' : 'CANTON ARCHIVES'} · ${formatExportStamp().toUpperCase()} · EDITION 1/1`, 92, 104)

  ctx.font = '900 32px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(d.playerName, 92, 146)

  ctx.font = '700 16px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#9aa3b2'
  ctx.fillText(`${d.teamName} (${d.record}) · ${d.playoffFinish} · ${d.ovr.toFixed(1)} OVR`, 92, 180)

  // Right PSA grade box
  roundRect(ctx, W - 210, 86, 122, 102, 14)
  ctx.fillStyle = '#2c230d'
  ctx.fill()
  ctx.strokeStyle = '#f5c542'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.font = '800 12px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#f5e2a8'
  ctx.fillText(d.score >= 90 ? 'GEM MT' : d.score >= 82 ? 'MINT' : 'GRADED', W - 149, 110)
  ctx.font = '900 46px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#f5c542'
  ctx.fillText(String(d.score), W - 149, 162)
  ctx.font = '700 11px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#cfd5df'
  ctx.fillText('SEASON SCORE', W - 149, 180)

  // Tier Headline
  ctx.textAlign = 'center'
  ctx.font = '900 22px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#2ee59d'
  ctx.fillText(d.tierLabel.toUpperCase(), W / 2, 254)

  // Dual Rank Badges + Center Circular Score Ring
  const cy = 370
  // Left: NFL Season Rank
  roundRect(ctx, 84, cy - 58, 200, 116, 18)
  ctx.fillStyle = '#171c24'
  ctx.fill()
  ctx.strokeStyle = '#f5c54266'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.font = '900 48px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#f5c542'
  ctx.fillText(`#${d.nflRank}`, 184, cy + 4)
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#9aa3b2'
  ctx.fillText(`${isCfb ? 'CFB' : 'NFL'} ${d.posId} THIS YEAR`, 184, cy + 36)

  // Center Gauge Ring
  ctx.beginPath()
  ctx.arc(W / 2, cy, 74, 0, Math.PI * 2)
  ctx.strokeStyle = '#232833'
  ctx.lineWidth = 12
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(W / 2, cy, 74, -Math.PI / 2, -Math.PI / 2 + (Math.min(100, d.score) / 100) * Math.PI * 2)
  ctx.strokeStyle = d.score >= 88 ? '#f5c542' : '#2ee59d'
  ctx.lineWidth = 12
  ctx.lineCap = 'round'
  ctx.stroke()
  ctx.font = '900 38px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(d.teamAbbr, W / 2, cy + 6)
  ctx.font = '800 12px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#9aa3b2'
  ctx.fillText(`${d.posId} · ${d.score}/100`, W / 2, cy + 30)

  // Right: All-Time Rank
  roundRect(ctx, W - 284, cy - 58, 200, 116, 18)
  ctx.fillStyle = '#171c24'
  ctx.fill()
  ctx.strokeStyle = '#2ee59d55'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.font = '900 48px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#eef0f3'
  ctx.fillText(`#${d.allTimeRank}`, W - 184, cy + 4)
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#9aa3b2'
  ctx.fillText(`ALL-TIME ${d.posId} YR`, W - 184, cy + 36)

  // 6-Stat Box Strip
  const cols = Math.min(6, d.stats.length)
  const statW = (W - 136 - (cols - 1) * 10) / Math.max(1, cols)
  d.stats.slice(0, 6).forEach((st, i) => {
    const sx = 68 + i * (statW + 10)
    roundRect(ctx, sx, 480, statW, 76, 12)
    ctx.fillStyle = '#151921'
    ctx.fill()
    ctx.strokeStyle = '#272d38'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.font = '800 11px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#8b919b'
    ctx.fillText(st.label.toUpperCase(), sx + statW / 2, 506)
    ctx.font = '900 22px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#eef0f3'
    ctx.fillText(st.value, sx + statW / 2, 538)
  })

  // Trophy Shelf
  roundRect(ctx, 68, 582, W - 136, 178, 16)
  ctx.fillStyle = '#0e1117'
  ctx.fill()
  ctx.strokeStyle = '#272d38'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText('TROPHY CASE & ACCOMPLISHMENTS', 92, 614)

  const awardsToShow = d.awards.length > 0 ? d.awards.slice(0, 6) : [isCfb ? 'Solid CFB Campaign' : 'Solid NFL Campaign']
  let ax = 92
  let ay = 640
  ctx.font = '800 15px Inter, system-ui, sans-serif'
  for (const aw of awardsToShow) {
    const tw = ctx.measureText(aw).width + 32
    if (ax + tw > W - 92) {
      ax = 92
      ay += 48
    }
    roundRect(ctx, ax, ay, tw, 36, 18)
    ctx.fillStyle = '#1c2430'
    ctx.fill()
    ctx.strokeStyle = '#f5c54266'
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = '#f5e2a8'
    ctx.fillText(aw, ax + 16, ay + 24)
    ax += tw + 10
  }

  // 8-Trait DNA Equalizer Spectrum
  roundRect(ctx, 68, 788, W - 136, 276, 16)
  ctx.fillStyle = '#0e1117'
  ctx.fill()
  ctx.strokeStyle = '#272d38'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.font = '800 13px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText('8-TRAIT BUILD DNA SPECTRUM', 92, 820)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#2ee59d'
  ctx.fillText(`⚡ ${d.bestTraitLabel}   ·   ⚠ ${d.weakTraitLabel}`, W - 92, 820)

  const barCount = Math.max(1, d.traits.length)
  const barGap = 14
  const barAreaW = W - 184
  const bw = (barAreaW - (barCount - 1) * barGap) / barCount
  const baseLineY = 1010
  const maxBarH = 140
  const maxScore = Math.max(...d.traits.map((t) => t.score), 99)
  const minScore = Math.min(...d.traits.map((t) => t.score), 60)

  d.traits.forEach((tr, i) => {
    const bx = 92 + i * (bw + barGap)
    const norm = Math.max(0.22, (tr.score - 55) / 45)
    const bh = Math.round(norm * maxBarH)
    const isBest = tr.score === maxScore
    const isWorst = tr.score === minScore && !isBest
    roundRect(ctx, bx, baseLineY - bh, bw, bh, 8)
    ctx.fillStyle = isBest ? '#2ee59d' : isWorst ? '#ff7b54' : d.teamColor
    ctx.globalAlpha = isBest || isWorst ? 0.95 : 0.68
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
    ctx.font = '900 16px Inter, system-ui, sans-serif'
    ctx.fillStyle = isBest ? '#2ee59d' : isWorst ? '#ff9f84' : '#eef0f3'
    ctx.fillText(String(tr.score), bx + bw / 2, baseLineY - bh - 8)
    ctx.font = '800 12px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#9aa3b2'
    ctx.fillText(tr.short, bx + bw / 2, baseLineY + 22)
  })

  // Footer brand
  ctx.textAlign = 'center'
  ctx.font = '800 16px Inter, system-ui, sans-serif'
  ctx.fillStyle = '#8b919b'
  ctx.fillText(isCfb ? 'CFBHub · Build a CFB Star Certified Collector Slab' : 'NFLHub · Build a Player Certified Collector Slab', W / 2, H - 64)

  const slug = d.playerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  triggerDownload(canvas, `${isCfb ? 'cfbhub' : 'nflhub'}-slab-${slug}.png`)
}
