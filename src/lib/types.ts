// Domain types for a single arc. `ISODate` is always 'YYYY-MM-DD' in local time,
// never a Date and never a UTC string, because every comparison in the app is a
// string comparison and a timezone shift would move a day.
export type ISODate = string
export type HabitId = string

export type Tier = 'non-neg' | 'extra' | 'aesthetic' | 'custom'

export interface Habit {
  id: HabitId
  name: string
  icon: string
  tier: Tier
  desc: string
  /**
   * The first day this habit is owed, set when it joins an arc that is already
   * running. Days before it are judged without it, so adding a habit in June
   * does not turn every perfect day since January into a partial one.
   */
  since?: ISODate
}

/** Only the habits done that day are present. An unchecked habit is absent, not `false`. */
export type DayEntry = Record<HabitId, boolean>
export type Entries = Record<ISODate, DayEntry>

/**
 * A warm-up is a short run taken before the arc it leads into. It behaves like
 * any other arc, and the only thing the mode changes is what the app calls it
 * and whether the tracker offers to roll it over when it ends.
 */
export type ArcMode = 'arc' | 'warmup'

/**
 * What somebody signed up for in setup. `year` runs to December 31, `partial`
 * is any dates they chose, and `winter` is October to December, which setup
 * only offers while the season is open. A year plan contains the winter arc.
 */
export type Plan = 'year' | 'partial' | 'winter'

export interface Settings {
  start: ISODate
  end: ISODate
  name: string | null
  /** Weekday numbers, 0 = Sunday, matching Date.getDay(). */
  activeDays: number[]
  /** Absent on arcs saved before warm-ups existed, which are all plain arcs. */
  mode?: ArcMode
  /** Absent on arcs saved before plans existed. Read it through `planOf`. */
  plan?: Plan
  /** Absent on arcs saved before reminders existed, which means both slots off. */
  reminders?: Reminders
  /**
   * The arc a warm-up is leading into, stashed when the warm-up replaces it so
   * the roll-over can hand back the dates the person actually chose. Cleared as
   * soon as it is resumed.
   */
  next?: NextArc
}

/** The two moments a day somebody wants nudging: setting up, and closing out. */
export type ReminderSlot = 'morning' | 'evening'

/**
 * Local reminder times as 'HH:MM' in 24 hour time, null when that slot is off.
 * These fire from the page or the service worker while the app is open. There is
 * no push server, so nothing here can reach a closed browser.
 */
export interface Reminders {
  morning: string | null
  evening: string | null
}

export type View =
  | 'landing' | 'about' | 'templates' | 'resources'
  | 'install' | 'feedback' | 'tracker' | 'dashboard' | 'workout' | 'changelog'

export type WorkoutKind = 'strength' | 'run' | 'cardio' | 'recovery'

export interface WorkoutExercise {
  id: string
  name: string
  /** Free text such as '3 × 8–10' or '20–30 min'. Shown as written, never parsed. */
  dose: string
  targets?: string
  note?: string
  /** A short label such as 'Warm-up' or 'Optional', shown beside the name. */
  tag?: string
  /** The parts of a block, each with its own count, e.g. 'Leg swings, 10 each side'. */
  steps?: string[]
}

export interface BodyweightTarget {
  id: string
  name: string
  amount: string
  /** How to break the amount up, or what counts. */
  how?: string
  /** Days a week: the least that keeps it on target and the most worth doing. */
  min: number
  max: number
  /** When to leave it out because the gym session already covers it. */
  skip?: string
}

export interface BodyweightGroup {
  title: string
  targets: BodyweightTarget[]
}

/** Dates each bodyweight target was logged, keyed by target id. */
export type BodyweightLog = Record<string, ISODate[]>

export interface WorkoutDay {
  id: string
  title: string
  goal: string
  kind: WorkoutKind
  exercises: WorkoutExercise[]
  /** What to do instead when the equipment is taken. */
  swaps?: string
}

export interface WorkoutPlan {
  name: string
  days: WorkoutDay[]
}

/** A plan that ships with the app. Somebody picks one, or copies one to edit. */
export interface BuiltInPlan {
  id: string
  summary: string
  plan: WorkoutPlan
}

export interface WorkoutLogEntry {
  date: ISODate
  dayId: string
  title: string
  cycle: number
}

/**
 * Where somebody is in the rotation. Sessions are numbered, not dated, so a
 * missed day leaves `done` untouched and the next session is simply the first
 * one without a date. `checks` only holds ticked exercises, like `DayEntry`.
 */
export interface WorkoutProgress {
  cycle: number
  done: Record<string, ISODate>
  checks: Record<string, Record<string, boolean>>
  log: WorkoutLogEntry[]
}

export type ChallengeMetric = 'checks' | 'perfect' | 'streak' | 'pct'

export interface Challenge {
  id: string
  label: string
  icon: string
  desc: string
  metric: ChallengeMetric
  /** 0 means "every scheduled day", resolved against the arc at render time. */
  target: number
}

export interface Achievement extends Challenge {
  value: number
  isPct: boolean
  unlock: boolean
  pct: number
  progress: string
}

export interface Stats {
  perfect: number
  scheduled: number
  totalChecked: number
  totalPossible: number
  /** Checks done out of every check the whole run could hold. Achievements read this. */
  pct: number
  /** Scheduled days up to today, and the checks they could hold. */
  soFar: number
  /** Checks done out of the checks owed up to today: how the run is going, not how far along it is. */
  rate: number
  perfectPct: number
  streak: number
  bestStreak: number
  dayNum: number
  remaining: number
}

export interface Template {
  id: string
  name: string
  icon: string
  habitIds: HabitId[]
  desc: string
}

export interface Release {
  version: string
  date: ISODate
  title: string
  summary: string
  sections: { title: string; items: string[] }[]
}

export interface Resource {
  name: string
  url: string
  desc: string
}

export interface ResourceGroup {
  title: string
  items: Resource[]
}

export interface MonthGroup {
  key: string
  label: string
  dates: ISODate[]
  scheduled: number
  perfect: number
}

export interface ArcRange {
  start: ISODate
  end: ISODate
}

export interface NextArc extends ArcRange {
  plan?: Plan
}

/** One finished run, kept as a few numbers so the history costs almost nothing to store. */
export interface ArcRecord {
  start: ISODate
  end: ISODate
  plan: Plan
  warmup?: boolean
  habits: number
  perfect: number
  scheduled: number
  pct: number
  best: number
}

/** A day's tally: how many habits were owed and how many were done. `rest` days owe nothing. */
export interface DayMark {
  done: number
  due: number
  rest: boolean
}

/** Not in lib.dom: Chrome-only, and only fires when the PWA is installable. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface Window {
    /** Set by public/pwa-install.js when the prompt fires before React mounts. */
    waInstallPrompt: BeforeInstallPromptEvent | null
  }
}

/**
 * Real quotes from named people, with a source anyone can check. Nothing here is
 * written in-house and dressed up as someone's wisdom, and nothing is a reworded
 * version of a line that belongs to a living author.
 */
export interface Quote {
  text: string
  author: string
  /** Book, essay or publication. Omitted only where the line has no single work. */
  source?: string
}
