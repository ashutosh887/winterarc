import type { ArcMode, ArcRange, ISODate, NextArc, Plan, Settings } from './types'

export const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

export const WEEKDAYS: { i: number; short: string }[] = [
  { i: 1, short: 'Mon' }, { i: 2, short: 'Tue' }, { i: 3, short: 'Wed' },
  { i: 4, short: 'Thu' }, { i: 5, short: 'Fri' }, { i: 6, short: 'Sat' }, { i: 0, short: 'Sun' },
]

export function ymd(d: Date): ISODate {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export function parseYMD(s: ISODate): Date {
  const [y, m, dd] = s.split('-').map(Number)
  return new Date(y, m - 1, dd)
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseYMD(b).getTime() - parseYMD(a).getTime()) / 86400000) + 1
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseYMD(s)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

export function todayYMD(): ISODate {
  return ymd(new Date())
}

export function weekdayOf(d: ISODate): number {
  return parseYMD(d).getDay()
}

export function isValidYMD(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseYMD(s).getTime())
}

export function yearNum(d: ISODate): number {
  return Number(d.slice(0, 4))
}

/** Monday to Sunday of the week `d` falls in. */
export function weekOf(d: ISODate): ISODate[] {
  const monday = addDays(d, -((weekdayOf(d) + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export const MAX_WARMUP_DAYS = 45

/** A year plan is not offered for the current year once fewer days than this are left in it. */
export const MIN_YEAR_DAYS = 21

export function yearRange(year: number): ArcRange {
  return { start: `${year}-01-01`, end: `${year}-12-31` }
}

/** The winter arc is always October 1 to December 31. */
export function winterOf(year: number): ArcRange {
  return { start: `${year}-10-01`, end: `${year}-12-31` }
}

/**
 * Where the calendar is relative to the winter arc. It is `closed` from January
 * until the warm-up window opens in mid August, and that is the only stretch in
 * which setup will not start one.
 */
export type Season = 'closed' | 'warmup' | 'live'

export function seasonOn(today: ISODate = todayYMD()): Season {
  const winter = winterOf(yearNum(today))
  if (today >= winter.start) return 'live'
  return today >= addDays(winter.start, -MAX_WARMUP_DAYS) ? 'warmup' : 'closed'
}

/** The next day winter arc mode can be started, for the off-season notice. */
export function seasonOpens(today: ISODate = todayYMD()): ISODate {
  const year = yearNum(today)
  const open = addDays(winterOf(year).start, -MAX_WARMUP_DAYS)
  return today <= open ? open : addDays(winterOf(year + 1).start, -MAX_WARMUP_DAYS)
}

export function warmUpBefore(target: ISODate, today: ISODate = todayYMD()): ArcRange | null {
  if (target <= today) return null
  const gap = daysBetween(today, target) - 1
  if (gap < 1 || gap > MAX_WARMUP_DAYS) return null
  return { start: today, end: addDays(target, -1) }
}

/** One thing setup can start: the dates, what to call it, and what it leads into. */
export interface PlanChoice {
  id: string
  plan: Plan
  label: string
  range: ArcRange
  mode: ArcMode
  next?: NextArc
}

export function yearChoices(today: ISODate = todayYMD()): PlanChoice[] {
  const year = yearNum(today)
  const out: PlanChoice[] = []
  if (daysBetween(today, `${year}-12-31`) >= MIN_YEAR_DAYS) {
    out.push({ id: `year-${year}`, plan: 'year', label: String(year), range: { start: today, end: `${year}-12-31` }, mode: 'arc' })
  }
  out.push({ id: `year-${year + 1}`, plan: 'year', label: String(year + 1), range: yearRange(year + 1), mode: 'arc' })
  return out
}

export function partialChoices(today: ISODate = todayYMD()): PlanChoice[] {
  return [30, 60, 90].map(n => ({
    id: `days-${n}`, plan: 'partial' as const, label: `${n} days`, range: { start: today, end: addDays(today, n - 1) }, mode: 'arc' as const,
  }))
}

/** Null while the season is closed. Before October it is a warm-up that rolls into the arc. */
export function winterChoice(today: ISODate = todayYMD()): PlanChoice | null {
  const season = seasonOn(today)
  if (season === 'closed') return null
  const winter = winterOf(yearNum(today))
  if (season === 'warmup') {
    return { id: 'winter', plan: 'winter', label: 'Winter arc', range: { start: today, end: addDays(winter.start, -1) }, mode: 'warmup', next: { ...winter, plan: 'winter' } }
  }
  return { id: 'winter', plan: 'winter', label: 'Winter arc', range: { start: today, end: winter.end }, mode: 'arc' }
}

/** What setup opens on: this year, or next year once this one is nearly over. */
export function recommendedChoice(today: ISODate = todayYMD()): PlanChoice {
  return yearChoices(today)[0]
}

/** Arcs saved before plans existed carry none, so the dates decide. */
export function planOf(settings: Pick<Settings, 'plan' | 'start' | 'end'> | null | undefined): Plan {
  if (!settings) return 'year'
  if (settings.plan === 'year' || settings.plan === 'partial' || settings.plan === 'winter') return settings.plan
  const winter = winterOf(yearNum(settings.end))
  return settings.end === winter.end && settings.start >= addDays(winter.start, -MAX_WARMUP_DAYS) ? 'winter' : 'partial'
}

/**
 * What a finished run rolls into with one tap. A partial run repeats its own
 * length from today. Everything else continues as a year plan, which on
 * January 1 is the whole new year.
 */
export function nextAfter(ended: { plan: Plan; days: number }, today: ISODate = todayYMD()): PlanChoice {
  if (ended.plan === 'partial') {
    const n = Math.max(1, Math.min(ended.days, 366))
    return { id: `days-${n}`, plan: 'partial', label: `${n} days`, range: { start: today, end: addDays(today, n - 1) }, mode: 'arc' }
  }
  return recommendedChoice(today)
}
