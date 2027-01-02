import { STORE, recordEvents } from '../support/e2e'

interface Visits { first: string | null; sent: string[] }

const PLAN = { start: '2026-03-01', end: '2026-05-29' }

/**
 * What the app has kept for its counts. The app writes it just after the page
 * paints, so this reads it again until it matches rather than reading it once.
 */
function keptShouldBe(expected: Visits | null) {
  cy.window().its('localStorage').invoke('getItem', STORE.visits).should(raw => {
    expect(raw === null ? null : JSON.parse(raw as string)).to.deep.equal(expected)
  })
}

/** Long enough for the app to have written something, for the tests that check it did not. */
const settle = () => cy.wait(400)

/** Moves to another day the way a person does: the tab is gone and the app is opened again. */
function openOn(date: string) {
  cy.setToday(date)
  cy.reload()
  cy.contains('Your arc · day')
}

/**
 * The app has no account, so nothing says whether a person came back. It keeps
 * the first day it was opened with a plan and sends one event name on a later
 * day. These tests check what is sent, that it is sent once, and that a build
 * with no analytics keeps and sends nothing.
 */
describe('Anonymous counts', () => {
  it('sends nothing on the first day and counts a return the next day, once', () => {
    const events = recordEvents()
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')
    keptShouldBe({ first: '2026-03-11', sent: [] })

    cy.reload()
    cy.contains('Your arc · day 11 of 90')
    cy.wrap(events).should('be.empty')

    openOn('2026-03-12')
    cy.wrap(events).should('deep.equal', ['returned_day_2'])
    keptShouldBe({ first: '2026-03-11', sent: ['returned_day_2'] })

    cy.reload()
    cy.contains('Your arc · day 12 of 90')
    cy.wrap(events).should('deep.equal', ['returned_day_2'])
  })

  it('counts day 7 and day 30 for somebody who keeps coming back', () => {
    const events = recordEvents()
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')

    openOn('2026-03-12')
    openOn('2026-03-16')
    cy.wrap(events).should('deep.equal', ['returned_day_2'])
    openOn('2026-03-17')
    cy.wrap(events).should('deep.equal', ['returned_day_2', 'returned_day_7'])
    openOn('2026-04-08')
    cy.wrap(events).should('deep.equal', ['returned_day_2', 'returned_day_7'])
    openOn('2026-04-09')
    cy.wrap(events).should('deep.equal', ['returned_day_2', 'returned_day_7', 'returned_day_30'])
    openOn('2026-04-20')
    cy.wrap(events).should('have.length', 3)
  })

  it('counts every day already passed when the first return is a late one', () => {
    const events = recordEvents()
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')

    openOn('2026-03-20')
    cy.wrap(events).should('deep.equal', ['returned_day_2', 'returned_day_7'])
  })

  it('does not count a visitor who has no plan', () => {
    const events = recordEvents()
    cy.setToday('2026-03-11')
    cy.visit('/')
    cy.contains('h1', 'Win the day.')
    cy.setToday('2026-03-12')
    cy.reload()
    cy.contains('h1', 'Win the day.')
    settle()
    keptShouldBe(null)
    cy.wrap(events).should('be.empty')
  })

  it('keeps and sends nothing on a build with no analytics', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')
    openOn('2026-03-12')
    cy.window().should('not.have.property', 'clarity')
    settle()
    keptShouldBe(null)
  })

  it('counts an install once', () => {
    const events = recordEvents()
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')
    // The app writes this in the same pass that starts listening for an install.
    keptShouldBe({ first: '2026-03-11', sent: [] })
    cy.window().then(win => { win.dispatchEvent(new win.Event('appinstalled')) })
    cy.wrap(events).should('deep.equal', ['app_installed'])

    cy.reload()
    cy.contains('Your arc · day 11 of 90')
    settle()
    cy.window().then(win => { win.dispatchEvent(new win.Event('appinstalled')) })
    keptShouldBe({ first: '2026-03-11', sent: ['app_installed'] })
    cy.wrap(events).should('deep.equal', ['app_installed'])
  })

  it('counts the first open from an iPhone home screen, which reports no install', () => {
    const events = recordEvents()
    cy.on('window:before:load', win => {
      Object.defineProperty(win.navigator, 'standalone', { value: true, configurable: true })
    })
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 11 of 90')
    cy.wrap(events).should('deep.equal', ['app_installed'])

    cy.reload()
    cy.contains('Your arc · day 11 of 90')
    keptShouldBe({ first: '2026-03-11', sent: ['app_installed'] })
    cy.wrap(events).should('deep.equal', ['app_installed'])
  })

  it('forgets the counts when everything is reset', () => {
    recordEvents()
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    keptShouldBe({ first: '2026-03-11', sent: [] })
    cy.get('section[aria-labelledby="data-title"]').contains('button', 'Reset everything').click()
    cy.get('[role="dialog"][aria-label="Reset everything"]').within(() => {
      cy.contains('label', 'Export a backup first').find('input').uncheck()
      cy.contains('button', 'Reset everything').click()
    })
    cy.location('pathname').should('eq', '/')
    cy.contains('h1', 'Win the day.')
    keptShouldBe(null)
  })
})
