import { isValidYMD } from './date'
import type { DayEntry, Entries, HabitId, ISODate } from './types'

/**
 * The daily log as it is written to storage.
 *
 * In memory the log is a plain `Entries` map, which is easy to read and what
 * every view uses. On disk that shape repeats a date and every habit id for
 * each day, about 20 KB a year. This packs the same information into one short
 * string per year: each day becomes a bitmask over `ids`, written in base 36,
 * and the days are joined with commas starting from the first logged day.
 * A year of five habits comes to roughly 1 KB.
 */
export interface PackedLog {
  v: 1
  /** Every habit id that appears in the log. A habit's position is its bit. */
  ids: HabitId[]
  /** Keyed by year: `<first day of year, base 36>:<mask>,<mask>,...` with empty for a day with no checks. */
  y: Record<string, string>
}

function dayIndex(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number)
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(y, 0, 1).getTime()) / 86400000)
}

function dateAt(year: number, index: number): ISODate {
  const d = new Date(year, 0, 1 + index)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function parse36(s: string): bigint {
  let n = 0n
  for (const ch of s) {
    const digit = parseInt(ch, 36)
    if (Number.isNaN(digit)) return 0n
    n = n * 36n + BigInt(digit)
  }
  return n
}

export function packLog(entries: Entries): PackedLog {
  const ids: HabitId[] = []
  const bit = new Map<HabitId, bigint>()
  const years = new Map<string, string[]>()
  for (const date of Object.keys(entries).sort()) {
    if (!isValidYMD(date)) continue
    const day = entries[date]
    let mask = 0n
    for (const id in day) {
      if (!day[id]) continue
      let b = bit.get(id)
      if (b === undefined) {
        b = 1n << BigInt(ids.length)
        ids.push(id)
        bit.set(id, b)
      }
      mask |= b
    }
    if (mask === 0n) continue
    const year = date.slice(0, 4)
    let slots = years.get(year)
    if (!slots) { slots = []; years.set(year, slots) }
    slots[dayIndex(date)] = mask.toString(36)
  }
  const y: Record<string, string> = {}
  for (const [year, slots] of years) {
    const first = slots.findIndex(s => s !== undefined)
    y[year] = `${first.toString(36)}:${Array.from(slots.slice(first), s => s ?? '').join(',')}`
  }
  return { v: 1, ids, y }
}

export function unpackLog(packed: unknown): Entries | null {
  const p = packed as Partial<PackedLog> | null
  if (!p || typeof p !== 'object' || !Array.isArray(p.ids) || !p.y || typeof p.y !== 'object') return null
  const entries: Entries = {}
  for (const [year, text] of Object.entries(p.y)) {
    const y = Number(year)
    if (!Number.isInteger(y) || typeof text !== 'string') continue
    const at = text.indexOf(':')
    const first = parseInt(text.slice(0, at), 36)
    if (at < 0 || Number.isNaN(first)) continue
    text.slice(at + 1).split(',').forEach((cell, i) => {
      if (!cell) return
      let mask = parse36(cell)
      const day: DayEntry = {}
      for (let b = 0; mask > 0n; b++, mask >>= 1n) {
        const id = p.ids![b]
        if ((mask & 1n) === 1n && typeof id === 'string') day[id] = true
      }
      entries[dateAt(y, first + i)] = day
    })
  }
  return entries
}

/** The codec `useLocalStorage` uses for the log key. */
export const LOG_CODEC = {
  parse(raw: string): Entries {
    return unpackLog(JSON.parse(raw)) ?? {}
  },
  stringify(entries: Entries): string {
    return JSON.stringify(packLog(entries))
  },
}
