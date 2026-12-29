import type { DayMark, ISODate } from './types'

/** One colour language for a day wherever it is drawn: white is all, grey is some, red is none. */
export type Tone = 'rest' | 'future' | 'perfect' | 'partial' | 'missed' | 'open'

export function dayTone(m: DayMark, d: ISODate, today: ISODate): Tone {
  if (m.rest) return 'rest'
  if (d > today) return 'future'
  if (m.due > 0 && m.done === m.due) return 'perfect'
  if (m.done > 0) return 'partial'
  return d < today ? 'missed' : 'open'
}

export const TONE_CELL: Record<Tone, string> = {
  rest: 'bg-zinc-950 border-zinc-800/70 text-zinc-500',
  future: 'bg-zinc-900 border-zinc-800/60 text-zinc-500',
  perfect: 'bg-white border-white text-zinc-900',
  partial: 'bg-zinc-300 border-zinc-300 text-zinc-900',
  missed: 'bg-red-500/15 border-red-500/20 text-red-300',
  open: 'bg-zinc-800 border-zinc-700 text-zinc-200',
}

export const TONE_BAR: Record<Tone, string> = {
  rest: 'bg-zinc-800', future: 'bg-zinc-800/60', perfect: 'bg-white', partial: 'bg-zinc-500', missed: 'bg-red-500/40', open: 'bg-zinc-700',
}
