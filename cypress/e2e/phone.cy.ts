// The app is mostly used on a phone, where the header links give way to a tab bar at the bottom.
const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const tabs = () => cy.get('nav[aria-label="Sections"]')
const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')

describe('On a phone', () => {
  beforeEach(() => {
    cy.viewport(390, 844)
    cy.setToday('2026-03-11')
  })

  it('sets up a plan and ticks a habit', () => {
    cy.visit('/')
    // Nobody gets app tabs before they have a plan.
    tabs().should('not.exist')
    cy.contains('button', 'Start free').click()
    setup().contains('[role="radio"]', /^Partial/).click()
    setup().contains('button', '30 days').click()
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()

    cy.location('pathname').should('eq', '/tracker')
    cy.contains('Your arc · day 1 of 30')
    tabs().should('be.visible')
    cy.habitRow('Deep work 90m').click()
    cy.habitRow('Deep work 90m').find('input').should('be.checked')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
  })

  it('moves between today, stats and workout from the tab bar', () => {
    cy.visitWithPlan('/tracker', PLAN)
    tabs().contains('a', 'Today').should('have.attr', 'aria-current', 'page')
    cy.get('header nav').should('not.be.visible')

    tabs().contains('a', 'Stats').click()
    cy.location('pathname').should('eq', '/dashboard')
    cy.contains('h1', 'Your arc')
    tabs().contains('a', 'Stats').should('have.attr', 'aria-current', 'page')

    tabs().contains('a', 'Workout').click()
    cy.location('pathname').should('eq', '/workout')
    cy.contains('h1', 'Pick a plan to start')

    tabs().contains('a', 'Today').click()
    cy.location('pathname').should('eq', '/tracker')
    cy.contains('#checkin-title', 'Today')
  })

  it('reaches the other pages from the More menu', () => {
    cy.visitWithPlan('/tracker', PLAN)
    cy.get('nav[aria-label="Menu"]').should('not.exist')
    tabs().contains('button', 'More').click().should('have.attr', 'aria-expanded', 'true')
    cy.get('nav[aria-label="Menu"]').contains('a', 'Templates').click()

    cy.location('pathname').should('eq', '/templates')
    cy.contains('h1', 'Start from a template')
    cy.get('nav[aria-label="Menu"]').should('not.exist')
  })

  it('never scrolls sideways on the main pages', () => {
    cy.visitWithPlan('/tracker', PLAN)
    ;['/tracker', '/dashboard', '/workout', '/templates', '/changelog'].forEach(path => {
      cy.visit(path)
      cy.get('main#main h1')
      cy.document().should(doc => {
        expect(doc.documentElement.scrollWidth, `${path} is no wider than the screen`).to.be.at.most(390)
      })
    })
  })
})

export {}
