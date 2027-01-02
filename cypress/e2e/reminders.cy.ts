import { STORE, recordEvents } from '../support/e2e'

interface SavedSettings { reminders: { morning: string | null; evening: string | null } }
interface Shown { title: string; body: string; tag: string }
type Permission = 'default' | 'granted' | 'denied'

const PLAN = { start: '2026-03-09', end: '2026-04-07' }
const BOTH_ON = { morning: '07:30', evening: '21:00' }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const remindersToggle = () => cy.contains('button[aria-expanded]', 'Reminders')
const reminders = () => remindersToggle().parent().parent()

/**
 * A headless browser has no notification tray and nobody to press Allow, so the
 * page gets a stand-in for `Notification`. It holds a permission the test picks,
 * grants it when asked, and records every notification the app raises.
 */
function fakeNotifications(permission: Permission, opts: { background?: boolean } = {}) {
  const state = { permission, asked: 0, shown: [] as Shown[] }
  cy.on('window:before:load', win => {
    class FakeNotification {
      static get permission() { return state.permission }
      static requestPermission() {
        state.asked++
        if (state.permission === 'default') state.permission = 'granted'
        return Promise.resolve(state.permission)
      }
      constructor(title: string, options: { body: string; tag: string }) {
        state.shown.push({ title, body: options.body, tag: options.tag })
      }
    }
    Object.defineProperty(win, 'Notification', { value: FakeNotification, configurable: true, writable: true })
    // The app only raises a reminder when nobody is looking at it.
    if (opts.background) win.document.hasFocus = () => false
  })
  return state
}

/**
 * A time as the app prints it. The app follows the browser's own locale, which
 * is 7:30 AM on one machine and 07:30 on another, so the test asks the same
 * browser instead of assuming either.
 */
function clock(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const at = new Date()
  at.setHours(hours, minutes, 0, 0)
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(at)
}

/** Long enough for a reminder to be raised, for the tests that check none was. */
const settle = () => cy.wait(400)

describe('Reminders', () => {
  it('are off until somebody turns them on, and ask the browser first', () => {
    const notifications = fakeNotifications('default')
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    remindersToggle().should('contain', 'Off').click()
    reminders().contains('button', 'Turn on reminders').click()

    remindersToggle().should('contain', `Morning ${clock('07:30')} · Evening ${clock('21:00')}`)
    reminders().find('[role="switch"][aria-label="Morning reminder"]').should('have.attr', 'aria-checked', 'true')
    reminders().find('[role="switch"][aria-label="Evening reminder"]').should('have.attr', 'aria-checked', 'true')
    reminders().contains('button', 'Send a test')
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', BOTH_ON)
    cy.wrap(notifications).its('asked').should('equal', 1)

    cy.reload()
    remindersToggle().should('contain', `Morning ${clock('07:30')} · Evening ${clock('21:00')}`)
  })

  it('counts reminders being turned on, and not every visit with them on', () => {
    const events = recordEvents()
    fakeNotifications('default')
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    remindersToggle().should('contain', 'Off').click()
    reminders().contains('button', 'Turn on reminders').click()
    remindersToggle().should('contain', 'Morning')
    cy.wrap(events).should('deep.equal', ['reminders_on'])

    cy.reload()
    remindersToggle().should('contain', 'Morning')
    cy.wrap(events).should('deep.equal', ['reminders_on'])
  })

  it('asks for permission when setup is saved with the reminders left on', () => {
    const notifications = fakeNotifications('default')
    cy.setToday('2026-03-11')
    cy.visit('/')
    cy.contains('button', 'Start free').click()
    cy.get('[role="dialog"][aria-label="Set up your plan"]').within(() => {
      cy.contains('button[aria-expanded]', 'Daily reminders').should('contain', `${clock('07:30')} · ${clock('21:00')}`)
      cy.contains('button', 'Continue').click()
      cy.contains('button', 'Save · 3').click()
    })
    cy.location('pathname').should('eq', '/tracker')
    cy.wrap(notifications).its('asked').should('equal', 1)
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', BOTH_ON)
    remindersToggle().should('contain', `Morning ${clock('07:30')} · Evening ${clock('21:00')}`)
  })

  it('saves no reminder times when both are switched off in setup', () => {
    const notifications = fakeNotifications('default')
    cy.setToday('2026-03-11')
    cy.visit('/')
    cy.contains('button', 'Start free').click()
    cy.get('[role="dialog"][aria-label="Set up your plan"]').within(() => {
      cy.contains('button[aria-expanded]', 'Daily reminders').click()
      cy.get('[role="switch"][aria-label="Morning reminder"]').click().should('have.attr', 'aria-checked', 'false')
      cy.get('[role="switch"][aria-label="Evening reminder"]').click().should('have.attr', 'aria-checked', 'false')
      cy.contains('button[aria-expanded]', 'Daily reminders').should('contain', 'Off')
      cy.contains('button', 'Continue').click()
      cy.contains('button', 'Save · 3').click()
    })
    cy.location('pathname').should('eq', '/tracker')
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', { morning: null, evening: null })
    remindersToggle().should('contain', 'Off')
    cy.wrap(notifications).its('asked').should('equal', 0)
  })

  it('sends a test notification that lists what is left today', () => {
    const notifications = fakeNotifications('granted')
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: BOTH_ON })
    cy.habitRow('Read 10 pages').click()
    checkIn().contains('1 of 3 done')
    remindersToggle().click()
    reminders().contains('button', 'Send a test').click()

    reminders().contains('[role="status"]', 'Sent. Check your notifications.')
    cy.wrap(notifications).its('shown').should('have.length', 1)
    cy.wrap(notifications).its('shown.0').should('include', {
      title: 'Day 3 of 30',
      body: '1 of 3 done. Walk 30 minutes, In bed by 11 left.',
    })
  })

  it('changes a time, switches one off, and turns both off', () => {
    fakeNotifications('granted')
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: BOTH_ON })
    remindersToggle().click()

    reminders().find('input[aria-label="Morning reminder time"]').should('have.value', '07:30').type('06:15')
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', { morning: '06:15', evening: '21:00' })

    reminders().find('[role="switch"][aria-label="Evening reminder"]').click().should('have.attr', 'aria-checked', 'false')
    reminders().find('input[aria-label="Evening reminder time"]').should('not.exist')
    remindersToggle().should('contain', `Morning ${clock('06:15')}`).and('not.contain', 'Evening')
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', { morning: '06:15', evening: null })

    reminders().contains('button', 'Turn both off').click()
    remindersToggle().should('contain', 'Off')
    reminders().contains('button', 'Send a test').should('not.exist')
    cy.stored<SavedSettings>(STORE.settings).its('reminders').should('deep.equal', { morning: null, evening: null })
  })

  it('says so when the browser is blocking notifications', () => {
    const notifications = fakeNotifications('denied')
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: BOTH_ON })
    remindersToggle().should('contain', 'Blocked for this site').click()
    reminders().contains('These times are saved, but notifications are blocked for this site.')
    reminders().contains('You blocked notifications for this site.')
    reminders().contains('button', 'Allow notifications').should('not.exist')
    reminders().contains('button', 'Send a test').should('not.exist')
    cy.wrap(notifications).its('asked').should('equal', 0)
  })

  it('raises a due reminder once while the app is in the background', () => {
    const notifications = fakeNotifications('granted', { background: true })
    cy.setToday('2026-03-11', '07:35')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: BOTH_ON })
    cy.contains('Your arc · day 3 of 30')

    cy.wrap(notifications).its('shown').should('have.length', 1)
    cy.wrap(notifications).its('shown.0').should('deep.equal', {
      title: 'Day 3 of 30',
      body: 'Nothing checked yet. Read 10 pages, Walk 30 minutes, In bed by 11.',
      tag: '2026-03-11:morning',
    })
    cy.window().its('localStorage').invoke('getItem', STORE.fired).should('equal', '["2026-03-11:morning"]')

    // Opening the app again in the same half hour does not raise it twice.
    cy.reload()
    cy.contains('Your arc · day 3 of 30')
    settle()
    cy.wrap(notifications).its('shown').should('have.length', 1)
  })

  it('stays quiet when the day is already perfect, and on a rest day', () => {
    const notifications = fakeNotifications('granted', { background: true })
    cy.setToday('2026-03-11', '09:00')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: { morning: '21:00', evening: null } })
    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('Perfect day')
    cy.setToday('2026-03-11', '21:05')
    cy.reload()
    checkIn().contains('Perfect day')
    settle()
    cy.wrap(notifications).its('shown').should('have.length', 0)

    // Saturday on a weekdays-only plan.
    cy.setToday('2026-03-14', '21:05')
    cy.visitWithPlan('/tracker', { ...PLAN, activeDays: [1, 2, 3, 4, 5], reminders: { morning: '21:00', evening: null } })
    checkIn().contains('Rest day. Nothing is owed.')
    settle()
    cy.wrap(notifications).its('shown').should('have.length', 0)
    cy.stored(STORE.fired).should('be.null')
  })

  it('says when a reminder time has passed without one being raised', () => {
    fakeNotifications('granted')
    cy.setToday('2026-03-11', '09:00')
    cy.visitWithPlan('/tracker', { ...PLAN, reminders: BOTH_ON })
    checkIn().contains('[role="status"]', 'Morning reminder time passed.')

    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('Morning reminder time passed.').should('not.exist')

    cy.setToday('2026-03-12', '22:00')
    cy.reload()
    checkIn().contains('[role="status"]', 'Both reminder times passed today.')
  })
})
