import { track } from '@/clarity'
import { daysBetween, isValidYMD } from './date'
import { KEYS, readStore, writeStore } from './storage'
import type { ISODate } from './types'

/**
 * Anonymous counts for the hosted site: did somebody come back on a later day,
 * and was the app installed. Only an event name is sent, never a date, a habit
 * or anything typed. A build with no analytics stores nothing and sends nothing.
 */

/** The first day the app was opened with a plan, and the events this browser has already sent. */
interface Visits { first: ISODate | null; sent: string[] }

/** The first day counts as day 1. Each event is sent once, on the first open that late or later. */
const RETURNS: [day: number, event: string][] = [
  [2, 'returned_day_2'],
  [7, 'returned_day_7'],
  [30, 'returned_day_30'],
]

const counting = () => typeof window.clarity === 'function'

function read(): Visits {
  const v = readStore<Partial<Visits> | null>(KEYS.visits, null)
  return {
    first: typeof v?.first === 'string' && isValidYMD(v.first) ? v.first : null,
    sent: Array.isArray(v?.sent) ? v.sent.filter(e => typeof e === 'string') : [],
  }
}

/** Sends an event the first time only. Nothing is sent when it cannot be remembered. */
export function trackOnce(name: string): void {
  if (!counting()) return
  const v = read()
  if (v.sent.includes(name)) return
  if (writeStore(KEYS.visits, { ...v, sent: [...v.sent, name] })) track(name)
}

/** Call when somebody with a plan opens the app. The first day sends nothing. */
export function noteVisit(today: ISODate): void {
  if (!counting()) return
  const v = read()
  if (!v.first) {
    writeStore(KEYS.visits, { ...v, first: today })
    return
  }
  const day = daysBetween(v.first, today)
  const due = RETURNS.filter(([from, event]) => day >= from && !v.sent.includes(event)).map(([, event]) => event)
  if (due.length && writeStore(KEYS.visits, { ...v, sent: [...v.sent, ...due] })) due.forEach(track)
}
