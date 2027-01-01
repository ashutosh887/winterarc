import { STORE } from '../support/e2e'

interface SavedSettings { start: string; end: string; plan: string; mode: string; next?: { start: string; end: string } }
interface PastRun { start: string; end: string; plan: string; perfect: number; scheduled: number; pct: number; best: number }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')
const dataCard = () => cy.get('section[aria-labelledby="data-title"]')

describe('When a plan ends', () => {
  it('rolls a 30 day run into another 30 days and files the old one', () => {
    cy.setToday('2026-03-09')
    cy.visitWithPlan('/tracker', { start: '2026-03-09', end: '2026-04-07' })
    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('Perfect day')

    // The day after the last day.
    cy.setToday('2026-04-08')
    cy.reload()
    cy.contains('h2', 'Your arc is complete.')
    cy.contains('1 of 30 days perfect, 3% of checks.')
    cy.contains('Another 30 days, from today to May 7.')
    cy.contains('button', 'Start another 30 days').click()

    cy.contains('h2', 'Your arc is complete.').should('not.exist')
    cy.contains('Your arc · day 1 of 30')
    cy.gridDay('2026-04-08').should('have.attr', 'aria-label', '2026-04-08, 0 of 3 done').and('have.attr', 'data-tone', 'open')
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-04-08', end: '2026-05-07', plan: 'partial', mode: 'arc' })
    })
    cy.stored<PastRun[]>(STORE.history).should(saved => {
      expect(saved).to.deep.equal([{ start: '2026-03-09', end: '2026-04-07', plan: 'partial', habits: 3, perfect: 1, scheduled: 30, pct: 3, best: 1 }])
    })
    // The day that was logged in the old run is still in the data.
    dataCard().contains('1 day logged')

    cy.get('header nav').contains('a', 'Stats').click()
    cy.contains('h2', 'Past runs').parent().within(() => {
      cy.contains('Arc')
      cy.contains('2026-03-09 to 2026-04-07')
      cy.contains('1/30 perfect · 3% · best 1')
    })
  })

  it('rolls a finished year into the next one', () => {
    cy.setToday('2027-01-01')
    cy.visitWithPlan('/tracker', { start: '2026-03-09', end: '2026-12-31', plan: 'year' })
    cy.contains('h2', '2026 is complete.')
    cy.contains('2027 runs from today to December 31.')
    cy.contains('button', 'Start 2027').click()

    cy.contains('2027 · day 1 of 365')
    cy.gridDay('2027-01-01').should('have.attr', 'data-tone', 'open')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2027-01-01', end: '2027-12-31', plan: 'year' })
    })
    // Nothing was logged in 2026, so there is no run worth filing.
    cy.stored(STORE.history).should('be.null')
  })

  it('offers a different plan instead of the same again', () => {
    cy.setToday('2026-04-08')
    cy.visitWithPlan('/tracker', { start: '2026-03-09', end: '2026-04-07' })
    cy.contains('h2', 'Your arc is complete.')
    cy.contains('button', 'Choose a plan').click()
    // A finished run is not offered back with its old dates.
    setup().contains('Set up your plan')
    setup().contains('[role="radio"]', /^Entire year/).should('have.attr', 'aria-checked', 'true')
    cy.get('#arc-start').should('have.value', '2026-04-08')
    cy.get('#arc-end').should('have.value', '2026-12-31')
  })

  it('stops taking checks once the run is over', () => {
    cy.setToday('2026-04-08')
    cy.visitWithPlan('/tracker', { start: '2026-03-09', end: '2026-04-07' })
    cy.contains('Your arc · day 30 of 30')
    cy.contains('#checkin-title', 'Yesterday')
    cy.get('[role="group"][aria-label="Pick a day"] button[aria-label="2026-04-08, today"]').should('be.disabled')
    cy.gridDay('2026-04-08').should('not.exist')
  })
})

describe('Before a plan starts', () => {
  const LATER = { start: '2026-03-20', end: '2026-04-18' }

  it('counts down to the first day', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', LATER)
    cy.contains('#checkin-title', 'Your arc')
    checkIn().contains('Starts March 20')
    checkIn().contains('days until you start').parent().should('contain', '9')
    checkIn().find('input[type="checkbox"]').should('not.exist')
    checkIn().contains('March 11 to March 19, then Your arc')
  })

  it('starts today instead when asked', () => {
    cy.setToday('2026-01-10')
    cy.visitWithPlan('/tracker', LATER)
    // Too far off for a warm-up, so the offer is to start now.
    checkIn().contains('button', 'Start today').click()
    cy.contains('Your arc · day 1 of 30')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-01-10', end: '2026-02-08' })
    })
  })

  it('runs a warm-up until the first day and then hands over to the plan', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', LATER)
    checkIn().contains('button', 'Start a warm-up').click()
    cy.contains('Warm-up · day 1 of 9')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-03-11', end: '2026-03-19', mode: 'warmup' })
      expect(saved?.next).to.include(LATER)
    })
    checkIn().contains('button', 'Mark all done').click()

    cy.setToday('2026-03-20')
    cy.reload()
    cy.contains('h2', 'Warm-up done.')
    cy.contains('Your arc runs March 20 to April 18.')
    cy.contains('button', 'Start your arc').click()

    cy.contains('Your arc · day 1 of 30')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ ...LATER, mode: 'arc' })
      expect(saved).not.to.have.property('next')
    })
    cy.stored<PastRun[]>(STORE.history).its('0').should('include', { start: '2026-03-11', end: '2026-03-19', warmup: true })
  })
})
