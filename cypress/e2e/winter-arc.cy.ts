import { STORE } from '../support/e2e'

interface SavedSettings { start: string; end: string; plan: string; mode: string; next?: { start: string; end: string; plan?: string } }

// The winter arc is October 1 to December 31. It can be started from August 17, with a warm-up.
const YEAR_PLAN = { start: '2026-03-09', end: '2026-12-31', plan: 'year' as const }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')
const winterCard = () => setup().contains('[role="radio"]', /^Winter arc/)
const winterStrip = () => cy.get('section[aria-label="Winter arc"]')
const streakTile = () => cy.get('button[aria-label="How streaks are counted"]').parent()

function openSetup() {
  cy.visit('/')
  cy.contains('button', 'Start free').click()
  setup().contains('h2', 'How long are you in for?')
}

describe('Winter arc, out of season', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
  })

  it('says when it opens and keeps it out of the menu', () => {
    cy.visit('/winter-arc')
    cy.contains('Out of season')
    cy.contains('Winter arc mode opens August 17, 45 days before October 1.')
    cy.contains('button', 'Start a year plan')
    cy.get('header nav').contains('a', 'Winter arc').should('not.exist')
    cy.get('html').should('not.have.attr', 'data-season')

    cy.visit('/')
    cy.contains('h3', 'Winter arc').parent().should('contain', 'In season only').and('contain', 'Winter arc opens August 17')
  })

  it('leaves the winter habits out of setup', () => {
    openSetup()
    winterCard().should('be.disabled')
    setup().contains('button', 'Continue').click()
    setup().contains('Non negotiables')
    setup().contains('Winter arc classics').should('not.exist')
    setup().contains('button', 'Cold shower').should('not.exist')
  })

  it('tells somebody on a year plan that it is already inside', () => {
    cy.visitWithPlan('/tracker', YEAR_PLAN)
    cy.contains('2026 · day 3 of 298')
    winterStrip().should('not.exist')
    cy.visit('/winter-arc')
    cy.contains('Your year plan includes it.')
  })
})

describe('Winter arc, in the warm-up weeks', () => {
  beforeEach(() => {
    cy.setToday('2026-09-01')
  })

  it('opens the page, the menu and the winter habits', () => {
    cy.visit('/winter-arc')
    cy.contains('Warm-up is open')
    cy.contains('The arc starts October 1.')
    cy.contains('button', 'Start your winter arc')
    cy.get('header nav').contains('a', 'Winter arc').should('have.attr', 'aria-current', 'page')
    cy.get('html').should('not.have.attr', 'data-season')

    cy.visit('/')
    cy.contains('h3', 'Winter arc').parent().should('contain', 'Open now').and('contain', 'Winter arc starts October 1. Warm-ups are open now.')
  })

  it('starts with a warm-up and rolls into the arc on October 1', () => {
    openSetup()
    winterCard().should('be.enabled').and('contain', 'October 1 to December 31.').click()
    winterCard().should('have.attr', 'aria-checked', 'true')
    setup().contains('Warm-up').parent().should('contain', '30 days')
    setup().contains('A warm-up from today, so you are not waiting. The winter arc starts October 1')
    cy.get('#arc-start').should('have.value', '2026-09-01')
    cy.get('#arc-end').should('have.value', '2026-09-30')
    setup().contains('button', 'Continue').click()
    setup().contains('Winter arc classics')
    setup().contains('button', 'Cold shower')
    setup().contains('button', 'Save · 3').click()

    cy.contains('Warm-up · day 1 of 30')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-09-01', end: '2026-09-30', plan: 'winter', mode: 'warmup' })
      expect(saved?.next).to.include({ start: '2026-10-01', end: '2026-12-31', plan: 'winter' })
    })
    checkIn().contains('button', 'Mark all done').click()

    cy.setToday('2026-10-01')
    cy.reload()
    cy.contains('h2', 'Warm-up done.')
    cy.contains('The winter arc runs October 1 to December 31.')
    cy.contains('button', 'Start the winter arc').click()

    cy.contains('Winter arc · day 1 of 92')
    cy.get('html').should('have.attr', 'data-season', 'winter')
    // Warm-up days do not count toward the arc.
    streakTile().should('contain', '0 days').and('contain', 'best 0')
    cy.gridDay('2026-10-01').should('have.attr', 'aria-label', '2026-10-01, 0 of 3 done')
    cy.gridDay('2026-09-01').should('not.exist')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-10-01', end: '2026-12-31', plan: 'winter', mode: 'arc' })
      expect(saved).not.to.have.property('next')
    })
  })

  it('tells somebody on a year plan that it starts on its own', () => {
    cy.visitWithPlan('/tracker', YEAR_PLAN)
    winterStrip().should('contain', 'Winter arc starts October 1.').and('contain', 'It is already part of your plan')
  })
})

describe('Winter arc, while it is running', () => {
  it('starts one from today when it is already under way', () => {
    cy.setToday('2026-10-15')
    cy.visit('/winter-arc')
    cy.contains('Running now')
    cy.contains('Day 15 of 92. It ends December 31.')
    cy.get('html').should('have.attr', 'data-season', 'winter')

    cy.contains('button', 'Start your winter arc').click()
    winterCard().click()
    setup().contains('The winter arc is running and ends December 31. You start from today.')
    setup().contains('78 days')
    cy.get('#arc-start').should('have.value', '2026-10-15')
    cy.get('#arc-end').should('have.value', '2026-12-31')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()

    cy.contains('Winter arc · day 1 of 78')
    // A winter arc of its own needs no second tally.
    winterStrip().should('not.exist')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-10-15', end: '2026-12-31', plan: 'winter', mode: 'arc' })
    })
  })

  it('counts October to December inside a year plan, with its own streak', () => {
    cy.setToday('2026-10-03')
    cy.visitWithPlan('/tracker', YEAR_PLAN)
    cy.contains('2026 · day 209 of 298')
    winterStrip().should('contain', 'Winter arc, day 3 of 92').and('contain', '0 perfect · streak 0 · 0% hit rate')
    winterStrip().contains('Part of 2026. Same habits, same grid, counted from October 1.')

    checkIn().contains('button', 'Mark all done').click()
    // Three checks out of the nine the winter arc has owed so far.
    winterStrip().should('contain', '1 perfect · streak 1 · 33% hit rate')
    streakTile().should('contain', '1 day')

    winterStrip().contains('a', 'About').click()
    cy.location('pathname').should('eq', '/winter-arc')
    cy.contains('Day 3 of 92. It ends December 31.')
    cy.contains('You are in it. Your plan counts 1 perfect day in this winter arc so far.')
  })

  it('closes again on January 1', () => {
    cy.setToday('2027-01-01')
    cy.visit('/winter-arc')
    cy.contains('Out of season')
    cy.contains('Winter arc mode opens August 17')
    cy.get('html').should('not.have.attr', 'data-season')
  })
})
