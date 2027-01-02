import { LOG_CODEC } from './log'
import type { Entries } from './types'

export const KEYS = {
  settings: 'wa_settings_v2',
  habits: 'wa_habits_v2',
  log: 'wa_log',
  history: 'wa_history',
  stars: 'wa_stars',
  fired: 'wa_reminders_fired',
  visits: 'wa_visits',
  workoutPlan: 'wa_workout_plan',
  workoutPlanId: 'wa_workout_plan_id',
  workout: 'wa_workout',
  bodyweight: 'wa_bodyweight',
} as const

/** Keys older builds wrote. They are read once by `migrateStorage` and then removed. */
const LEGACY_KEYS = ['wa_settings', 'wa_habits', 'wa_entries'] as const

/** Everything that holds something the person made. A cached star count is not theirs. */
export const DATA_KEYS: string[] = [
  KEYS.settings, KEYS.habits, KEYS.log, KEYS.history, KEYS.workoutPlan, KEYS.workoutPlanId, KEYS.workout, KEYS.bodyweight,
]

export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeStore(key: string, val: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}

export function clearArcStorage(): void {
  for (const k of [...Object.values(KEYS), ...LEGACY_KEYS]) {
    try { localStorage.removeItem(k) } catch { /* private mode */ }
  }
}

/**
 * Moves what a 1.x build saved into the current keys. It runs once before the
 * app renders, and an old key is only deleted after its replacement has been
 * written, so a failed write leaves the original in place.
 */
export function migrateStorage(): void {
  try {
    const oldLog = localStorage.getItem('wa_entries')
    if (oldLog !== null) {
      if (localStorage.getItem(KEYS.log) === null) {
        const parsed = JSON.parse(oldLog) as Entries
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) localStorage.setItem(KEYS.log, LOG_CODEC.stringify(parsed))
      }
      localStorage.removeItem('wa_entries')
    }
    const oldHabits = localStorage.getItem('wa_habits')
    if (oldHabits !== null) {
      const current = readStore<unknown>(KEYS.habits, null)
      const parsed = JSON.parse(oldHabits) as unknown
      if (!Array.isArray(current) && Array.isArray(parsed) && parsed.length) localStorage.setItem(KEYS.habits, oldHabits)
      localStorage.removeItem('wa_habits')
    }
    const oldSettings = localStorage.getItem('wa_settings')
    if (oldSettings !== null) {
      if (localStorage.getItem(KEYS.settings) === null) localStorage.setItem(KEYS.settings, oldSettings)
      localStorage.removeItem('wa_settings')
    }
  } catch { /* storage blocked or an old value was not JSON: leave everything as it is */ }
}

/** Characters stored under the app's own keys, which is bytes for everything it writes. */
export function dataBytes(): number {
  let n = 0
  for (const k of DATA_KEYS) {
    try { n += localStorage.getItem(k)?.length ?? 0 } catch { /* private mode */ }
  }
  return n
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} bytes`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}
