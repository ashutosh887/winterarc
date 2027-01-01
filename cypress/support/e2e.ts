/**
 * Loaded before every spec. It does three things: stops the service worker,
 * pins the calendar, and gives the specs a quick way to start with a saved plan.
 */

/** The keys the app saves a plan under. They match `KEYS` in src/lib/storage.ts. */
export const STORE = {
  settings: 'wa_settings_v2',
  habits: 'wa_habits_v2',
  log: 'wa_log',
  workout: 'wa_workout',
  workoutPlanId: 'wa_workout_plan_id',
} as const

export const HABITS = ['Read 10 pages', 'Walk 30 minutes', 'In bed by 11']

export interface SeedPlan {
  start: string
  end: string
  plan?: 'year' | 'partial' | 'winter'
  /** Weekday numbers, 0 is Sunday. Every day when left out. */
  activeDays?: number[]
  habits?: string[]
}

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Sets the day the app believes it is, as 'YYYY-MM-DD'. Call it before
       * `cy.visit`. Call it again and reload to move to another day.
       */
      setToday(date: string): Chainable<void>
      /** Opens a page as somebody who already saved this plan. */
      visitWithPlan(path: string, plan: SeedPlan): Chainable<void>
      /** The square for one day in the grid. */
      gridDay(date: string): Chainable<JQuery<HTMLElement>>
      /** The row for one habit on the today card. */
      habitRow(name: string): Chainable<JQuery<HTMLElement>>
      /** One value out of the browser's localStorage, parsed from JSON. Null when nothing is saved. */
      stored<T = unknown>(key: string): Chainable<T | null>
    }
  }
}

/**
 * The production build registers a service worker that caches the whole app and
 * reloads the page when a newer build takes over. Inside a test that means a
 * stale copy of the app after a rebuild, and a reload in the middle of a spec.
 * The tests are about the app, not the cache, so registration is switched off.
 */
Cypress.on('window:before:load', win => {
  const sw = win.navigator.serviceWorker
  if (!sw) return
  sw.register = () => new Promise<ServiceWorkerRegistration>(() => {})
})

/** Nine in the morning, local time, so no timezone can push the date to a neighbour. */
function morningOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 9).getTime()
}

/**
 * Only `Date` is faked. Timers keep running, because React and the app's own
 * timeouts need them, and freezing those would hang the page.
 *
 * Moving to another day takes a new clock. Cypress installs the clock again on
 * every page load with the time it was first given, so `clock.setSystemTime`
 * followed by a reload lands back on the first day. Restoring the old clock
 * lets `cy.clock` make a new one that starts on the new day.
 */
Cypress.Commands.add('setToday', date => {
  const at = morningOf(date)
  cy.clock(at, ['Date']).then(clock => { clock.restore() })
  cy.clock(at, ['Date'])
})

Cypress.Commands.add('visitWithPlan', (path, plan) => {
  const settings = {
    start: plan.start,
    end: plan.end,
    name: null,
    plan: plan.plan ?? 'partial',
    mode: 'arc',
    activeDays: plan.activeDays ?? [0, 1, 2, 3, 4, 5, 6],
    reminders: { morning: null, evening: null },
  }
  const habits = (plan.habits ?? HABITS).map((name, i) => ({ id: `habit-${i + 1}`, name, icon: 'flag', tier: 'custom', desc: '' }))
  cy.visit(path, {
    onBeforeLoad(win) {
      win.localStorage.setItem(STORE.settings, JSON.stringify(settings))
      win.localStorage.setItem(STORE.habits, JSON.stringify(habits))
    },
  })
})

Cypress.Commands.add('gridDay', date => cy.get(`section[aria-labelledby="grid-title"] button[aria-label^="${date},"]`))

Cypress.Commands.add('habitRow', name => cy.contains('section[aria-labelledby="checkin-title"] label', name))

Cypress.Commands.add('stored', key => cy.window().then(win => {
  const raw = win.localStorage.getItem(key)
  return raw === null ? null : JSON.parse(raw)
}))
