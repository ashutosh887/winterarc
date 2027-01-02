import { STORE } from '../support/e2e'

const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
const SAFARI_NOTE = 'Safari can clear what a site saved after seven days without a visit.'

/** Makes the next page load read as another browser. Call it before `cy.visit`. */
function browseAs(userAgent: string) {
  cy.on('window:before:load', win => {
    Object.defineProperty(win.navigator, 'userAgent', { value: userAgent, configurable: true })
  })
}

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const dataCard = () => cy.get('section[aria-labelledby="data-title"]')

describe('Saved data', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
  })

  it('converts what a 1.x build saved and removes the old keys', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem('wa_settings', JSON.stringify({ ...PLAN, name: 'Asha', activeDays: [0, 1, 2, 3, 4, 5, 6] }))
        win.localStorage.setItem('wa_habits', JSON.stringify([
          { id: 'gym', name: 'Gym / Train 45m', icon: 'dumbbell', tier: 'non-neg', desc: '' },
          { id: 'sleep', name: 'Sleep 7.5h / In bed 22:30', icon: 'moon', tier: 'non-neg', desc: '' },
        ]))
        win.localStorage.setItem('wa_entries', JSON.stringify({ '2026-03-09': { gym: true, sleep: true }, '2026-03-10': { sleep: true } }))
      },
    })

    cy.location('pathname').should('eq', '/tracker')
    cy.contains('Your arc · day 3 of 30')
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 2 of 2 done')
    cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 1 of 2 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 0 of 2 done')

    cy.stored(STORE.settings).should('include', { ...PLAN, name: 'Asha' })
    cy.stored<{ v: number; ids: string[] }>(STORE.log).should(log => {
      expect(log?.v).to.equal(1)
      expect(log?.ids).to.have.members(['gym', 'sleep'])
    })
    ;['wa_settings', 'wa_habits', 'wa_entries'].forEach(key => {
      cy.window().its('localStorage').invoke('getItem', key).should('be.null')
    })
  })

  it('stores a day of checks in a few bytes and shows the size', () => {
    cy.visitWithPlan('/tracker', PLAN)
    dataCard().contains('0 days logged')
    checkIn().contains('button', 'Mark all done').click()
    dataCard().contains('1 day logged')
    cy.window().its('localStorage').invoke('getItem', STORE.log).should('have.length.lessThan', 120)
    dataCard().contains('dt', 'Your data').parent().find('dd').first().invoke('text').should('match', /^\d+ bytes$/)
  })

  it('opens as new when the saved plan is unreadable', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem(STORE.settings, 'not json {')
        win.localStorage.setItem(STORE.habits, '42')
      },
    })
    cy.contains('h1', 'Win the day.')
    cy.contains('button', 'Start free')
  })

  it('keeps the plan when only the log is unreadable', () => {
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 3 of 30')
    cy.window().then(win => { win.localStorage.setItem(STORE.log, '{"v":1,"ids":"oops"') })
    cy.reload()
    cy.contains('Your arc · day 3 of 30')
    checkIn().contains('0 of 3 done')
    cy.habitRow('Read 10 pages').click()
    checkIn().contains('1 of 3 done')
  })

  it('warns when the browser refuses to save', () => {
    cy.visitWithPlan('/tracker', PLAN)
    cy.get('[role="alert"]').should('not.exist')
    cy.window().then(win => {
      win.Storage.prototype.setItem = () => { throw new Error('storage is blocked') }
    })
    cy.habitRow('Read 10 pages').click()
    cy.contains('[role="alert"]', 'This browser is blocking storage, so nothing you check here will be saved.')
  })

  it('follows a check made in another tab', () => {
    cy.visitWithPlan('/tracker', PLAN)
    checkIn().contains('0 of 3 done')
    // What another tab would have written for today: day 69 of the year, first habit ticked.
    const log = JSON.stringify({ v: 1, ids: ['habit-1'], y: { 2026: '1x:1' } })
    cy.window().then(win => {
      win.localStorage.setItem(STORE.log, log)
      win.dispatchEvent(new win.StorageEvent('storage', { key: STORE.log, newValue: log, storageArea: win.localStorage }))
    })
    cy.habitRow('Read 10 pages').find('input').should('be.checked')
    checkIn().contains('1 of 3 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
  })

  it('says nothing about the browser clearing data in Chrome', () => {
    cy.visitWithPlan('/tracker', PLAN)
    dataCard().contains('0 days logged')
    dataCard().find('[role="note"]').should('not.exist')
  })

  ;[['an iPhone', IPHONE_SAFARI], ['a Mac', MAC_SAFARI]].forEach(([device, userAgent]) => {
    it(`tells Safari on ${device} that it can clear saved data, and points to the install page`, () => {
      browseAs(userAgent)
      cy.visitWithPlan('/tracker', PLAN)
      dataCard().contains('[role="note"]', SAFARI_NOTE).contains('button', 'Install the app').click()
      cy.location('pathname').should('eq', '/install')
      cy.contains('li', `${SAFARI_NOTE} The app on your home screen keeps its data.`)
    })
  })

  it('drops that note once the app is opened from the home screen', () => {
    browseAs(IPHONE_SAFARI)
    cy.on('window:before:load', win => {
      Object.defineProperty(win.navigator, 'standalone', { value: true, configurable: true })
    })
    cy.visitWithPlan('/tracker', PLAN)
    dataCard().contains('0 days logged')
    dataCard().find('[role="note"]').should('not.exist')
  })

  it('says so after an update and links to what changed', () => {
    cy.readFile('package.json').then((pkg: { version: string }) => {
      cy.visitWithPlan('/tracker', PLAN)
      // The app reads this flag once as it starts and then removes it. Set before the
      // first render, it would be used up by this page and gone by the reload.
      cy.contains('Your arc · day 3 of 30')
      cy.window().then(win => { win.sessionStorage.setItem('wa_updated', '1') })
      cy.reload()
      cy.contains('[role="status"]', `Updated to v${pkg.version}. Your data is untouched.`).contains('button', 'See what changed').click()
      cy.location('pathname').should('eq', '/changelog')
      cy.contains('Your data is untouched.').should('not.exist')
      cy.contains(`You are on version ${pkg.version}.`)
    })
  })
})
