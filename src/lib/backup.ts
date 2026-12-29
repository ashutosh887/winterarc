import { isHabit } from './habits'
import { LOG_CODEC } from './log'
import { KEYS, readStore, writeStore } from './storage'
import type { ArcRecord, DayMark, Entries, Habit, ISODate, Settings } from './types'

/** What an export holds. 1.x exports have no `app` or `format` and restore the same way. */
export interface Backup {
  app?: string
  format?: number
  exportedAt?: string
  settings: Settings
  habits: Habit[]
  entries: Entries
  history?: ArcRecord[]
  workout?: { planId?: unknown; plan?: unknown; progress?: unknown; bodyweight?: unknown }
}

export function buildBackup(settings: Settings, habits: Habit[], entries: Entries, history: ArcRecord[]): Backup {
  const progress = readStore<unknown>(KEYS.workout, null)
  const bodyweight = readStore<unknown>(KEYS.bodyweight, null)
  const workout = progress || bodyweight
    ? { planId: readStore<unknown>(KEYS.workoutPlanId, null), plan: readStore<unknown>(KEYS.workoutPlan, null), progress, bodyweight }
    : undefined
  return { app: 'winnerarc', format: 2, exportedAt: new Date().toISOString(), settings, habits, entries, history: history.length ? history : undefined, workout }
}

export function download(name: string, body: string, type: string): void {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/** Null when the file is not one of this app's exports. */
export function parseBackup(text: string): Backup | null {
  let data: unknown
  try { data = JSON.parse(text) } catch { return null }
  if (!isRecord(data) || !isRecord(data.settings) || !Array.isArray(data.habits) || !isRecord(data.entries)) return null
  const s = data.settings
  if (typeof s.start !== 'string' || typeof s.end !== 'string') return null
  const habits = data.habits.filter(isHabit)
  if (!habits.length) return null
  return {
    settings: s as unknown as Settings,
    habits,
    entries: data.entries as Entries,
    history: Array.isArray(data.history) ? (data.history as ArcRecord[]) : undefined,
    workout: isRecord(data.workout) ? data.workout : undefined,
  }
}

/** Replaces everything saved in this browser with the backup. The caller reloads afterwards. */
export function restoreBackup(b: Backup): boolean {
  try {
    localStorage.setItem(KEYS.log, LOG_CODEC.stringify(b.entries))
  } catch {
    return false
  }
  writeStore(KEYS.settings, b.settings)
  writeStore(KEYS.habits, b.habits)
  writeStore(KEYS.history, b.history ?? [])
  const w = b.workout
  for (const [key, val] of [[KEYS.workoutPlanId, w?.planId], [KEYS.workoutPlan, w?.plan], [KEYS.workout, w?.progress], [KEYS.bodyweight, w?.bodyweight]] as const) {
    if (val === undefined || val === null) { try { localStorage.removeItem(key) } catch { /* private mode */ } } else writeStore(key, val)
  }
  return true
}

function csvCell(s: string | number): string {
  const v = String(s)
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return `"${safe.replace(/"/g, '""')}"`
}

export function buildCSV(habits: Habit[], entries: Entries, dates: ISODate[], mark: (d: ISODate) => DayMark): string {
  const header = ['date', ...habits.map(h => csvCell(h.name)), 'perfect']
  const rows = [...new Set([...dates, ...Object.keys(entries)])].sort().map(d => {
    const e = entries[d] || {}
    const m = mark(d)
    return [d, ...habits.map(h => (e[h.id] ? '1' : '0')), m.due > 0 && m.done === m.due ? '1' : '0'].join(',')
  })
  return [header.join(','), ...rows].join('\n')
}
