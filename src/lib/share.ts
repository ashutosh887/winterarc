import { SITE } from './site'
import type { Achievement, DayMark, ISODate, Stats } from './types'

/** Everything the share card needs, gathered once when somebody taps share. */
export interface ShareData {
  headline: string
  short: string
  fileStem: string
  habits: string[]
  stats: Stats
  dates: ISODate[]
  marks: DayMark[]
  today: ISODate
  quote: { text: string; credit: string; share: string }
  achievement?: Achievement
}

const ACCENT = '#fbbf24'

/**
 * Draws the 1200 by 630 card. The canvas is made for the call and dropped
 * afterwards, so its three megabytes of pixels are not held while nobody is sharing.
 */
function draw(data: ShareData): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const { achievement, stats } = data
  const W = 1200, H = 630, PAD = 64
  canvas.width = W; canvas.height = H

  ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#27272a'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2)

  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r)
    else ctx.rect(x, y, w, h)
    ctx.fill()
  }

  const mark = (cx: number, cy: number, r: number) => {
    const u = r / 32
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = '#18181b'; ctx.fill()
    ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 2 * u; ctx.stroke()
    const poly = (pts: [number, number][], fill: string) => {
      ctx.beginPath()
      pts.forEach(([x, y], i) => { const a = cx + (x - 32) * u, b = cy + (y - 32) * u; if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b) })
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill()
    }
    poly([[11, 45], [26, 19], [34, 33], [39, 25], [53, 45]], '#fafafa')
    poly([[21.4, 27], [30.6, 27], [26, 19]], ACCENT)
  }
  const brand = SITE.name.toUpperCase()
  mark(PAD + 15, 62, 15)
  ctx.fillStyle = '#fafafa'; ctx.font = '700 21px ui-sans-serif,system-ui'
  ctx.fillText(brand, PAD + 40, 70)
  const markWidth = 40 + ctx.measureText(brand).width
  ctx.fillStyle = '#52525b'; ctx.font = '400 17px ui-monospace,monospace'
  ctx.fillText(SITE.tagline, PAD + markWidth + 18, 70)

  ctx.fillStyle = '#fafafa'; ctx.font = '800 58px ui-sans-serif,system-ui'
  ctx.fillText(achievement ? achievement.label : data.headline, PAD, 148)
  ctx.fillStyle = '#a1a1aa'; ctx.font = '400 21px ui-sans-serif,system-ui'
  const names = data.habits
  let sub = achievement ? achievement.desc : names.join(', ')
  if (!achievement && sub.length > 74) {
    const kept: string[] = []
    for (const n of names) {
      if ([...kept, n].join(', ').length > 60) break
      kept.push(n)
    }
    sub = kept.length ? `${kept.join(', ')} and ${names.length - kept.length} more` : `${names.length} habits`
  }
  ctx.fillText(sub.length > 74 ? `${sub.slice(0, 71)}...` : sub, PAD, 184)

  const cells: [string, string][] = [
    ['PERFECT DAYS', `${stats.perfect}`],
    ['HIT RATE', `${stats.rate}%`],
    ['STREAK', `${stats.streak}`],
    ['BEST', `${stats.bestStreak}`],
  ]
  const cw = (W - PAD * 2 - 12 * 3) / 4
  cells.forEach(([label, value], i) => {
    const x = PAD + i * (cw + 12)
    box(x, 214, cw, 88, 16, '#18181b')
    ctx.fillStyle = '#71717a'; ctx.font = '500 12px ui-monospace,monospace'
    ctx.fillText(label, x + 18, 244)
    ctx.fillStyle = '#fafafa'; ctx.font = '700 34px ui-sans-serif,system-ui'
    ctx.fillText(value, x + 18, 284)
  })

  const gy = 330, bandH = 170
  const n = data.dates.length
  const gap = n > 200 ? 3 : 5
  let cols = Math.ceil(Math.sqrt(n * (W - PAD * 2) / bandH))
  cols = Math.max(14, Math.min(cols, n))
  let cell = Math.floor((W - PAD * 2 - gap * (cols - 1)) / cols)
  let rows = Math.ceil(n / cols)
  while (rows * (cell + gap) > bandH && cell > 4) {
    cell -= 1
    cols = Math.floor((W - PAD * 2 + gap) / (cell + gap))
    rows = Math.ceil(n / cols)
  }
  const gx = Math.round((W - (cols * cell + (cols - 1) * gap)) / 2)
  data.dates.forEach((d, i) => {
    const m = data.marks[i]
    const color = m.rest ? '#151517' : d > data.today ? '#27272a' : m.done === 0 ? '#4c1d1d' : m.done === m.due ? '#fafafa' : '#a1a1aa'
    box(gx + (i % cols) * (cell + gap), gy + Math.floor(i / cols) * (cell + gap), cell, cell, Math.min(5, cell / 3), color)
  })

  const fit = (text: string, max: number) => {
    if (ctx.measureText(text).width <= max) return text
    let cut = text
    while (cut.length > 1 && ctx.measureText(`${cut}...`).width > max) cut = cut.slice(0, -1)
    return `${cut}...`
  }
  const textW = W - PAD * 2
  ctx.fillStyle = '#d4d4d8'; ctx.font = '400 20px ui-sans-serif,system-ui'
  ctx.fillText(fit(`"${data.quote.text}"`, textW), PAD, 544)
  ctx.fillStyle = '#71717a'; ctx.font = '400 15px ui-sans-serif,system-ui'
  ctx.fillText(fit(data.quote.credit, textW), PAD, 570)

  ctx.fillStyle = '#52525b'; ctx.font = '500 14px ui-monospace,monospace'
  ctx.fillText(SITE.url.replace('https://', ''), PAD, 600)
  const legend: [string, string][] = [['#fafafa', 'all'], ['#a1a1aa', 'some'], ['#4c1d1d', 'none']]
  let lx = W - PAD
  for (let i = legend.length - 1; i >= 0; i--) {
    const [c, label] = legend[i]
    lx -= ctx.measureText(label).width
    ctx.fillStyle = '#52525b'
    ctx.fillText(label, lx, 600)
    lx -= 10
    box(lx - 10, 589, 10, 10, 3, c)
    lx -= 26
  }
  return canvas
}

function fileName(data: ShareData): string {
  return `winnerarc-${data.achievement ? data.achievement.id : data.fileStem}.png`
}

export function downloadCard(data: ShareData): void {
  const canvas = draw(data)
  if (!canvas) return
  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = fileName(data)
  a.click()
}

export function shareToX(data: ShareData): void {
  downloadCard(data)
  const { achievement: a, stats } = data
  const text = a
    ? `${a.label}. ${data.short}, ${stats.rate}% hit rate, streak ${stats.streak}.\n\n${data.quote.share}\n`
    : `${data.short}. ${stats.perfect} perfect days, ${stats.rate}% hit rate, streak ${stats.streak}.\n\n${data.quote.share}\n`
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(SITE.url)}`, '_blank', 'noopener,noreferrer,width=600,height=400')
}

export function shareToWhatsApp(data: ShareData): void {
  const { achievement: a, stats } = data
  const lead = a ? `${a.label} unlocked.` : `${SITE.name}.`
  const text = `${lead} ${data.short}, ${stats.rate}% hit rate, streak ${stats.streak}.\n\n${data.quote.share}\n\n${SITE.url}`
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
}

export async function nativeShare(data: ShareData): Promise<void> {
  const { achievement: a, stats } = data
  if (!navigator.share) return shareToX(data)
  const text = a ? `${a.label}. ${a.desc}\n\n${data.quote.share}` : `${data.short}, ${stats.rate}% hit rate\n\n${data.quote.share}`
  const payload = { title: SITE.name, text, url: SITE.url }
  try {
    const canvas = draw(data)
    const blob = canvas && await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (blob) {
      const file = new File([blob], fileName(data), { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ ...payload, files: [file] })
        return
      }
    }
  } catch { /* fall through to a text-only share */ }
  try { await navigator.share(payload) } catch { /* dismissed */ }
}

export type ShareVia = 'x' | 'whatsapp' | 'png' | 'native'

export function shareVia(via: ShareVia, data: ShareData): void {
  if (via === 'x') shareToX(data)
  else if (via === 'whatsapp') shareToWhatsApp(data)
  else if (via === 'png') downloadCard(data)
  else void nativeShare(data)
}
