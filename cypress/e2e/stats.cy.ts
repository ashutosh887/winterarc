// A 30 day plan opened on its third day: day one perfect, one check on day two, nothing yet today.
const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const card = (label: string) => cy.contains(label).parent()
const weekly = () => cy.contains('div', /^Weekly$/).parent().parent()

function logThreeDays() {
  cy.setToday('2026-03-11')
  cy.visitWithPlan('/tracker', PLAN)
  cy.gridDay('2026-03-09').click()
  cy.contains('#checkin-title', 'Monday, Mar 9')
  checkIn().contains('button', 'Mark all done').click()
  cy.gridDay('2026-03-10').click()
  cy.contains('#checkin-title', 'Yesterday')
  cy.habitRow('Walk 30 minutes').click()
  cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 1 of 3 done')
  cy.get('header nav').contains('a', 'Stats').click()
  cy.location('pathname').should('eq', '/dashboard')
}

describe('Stats', () => {
  it('has nothing to show before there is a plan', () => {
    cy.visit('/dashboard')
    cy.contains('h1', 'Nothing to track yet')
    cy.get('header nav').contains('a', 'Stats').should('not.exist')
  })

  it('adds up the hit rate, perfect days and streaks', () => {
    logThreeDays()
    cy.contains('h1', 'Your arc')
    cy.contains('March 9 to April 7 · 3 habits · every day')
    // Four checks out of the nine owed so far.
    card('Hit rate so far').should('contain', '44%').and('contain', '4 checks')
    cy.contains('div', /^1Perfect$/)
    cy.contains('div', /^0Streak$/)
    cy.contains('div', /^1Best$/)
  })

  it('unlocks the challenges that have been met and counts toward the rest', () => {
    logThreeDays()
    cy.contains('2/11 unlocked')
    cy.get('button[aria-label="Share First check"]')
    cy.get('button[aria-label="Share Perfect day"]')
    cy.get('button[aria-label="Share 3 day streak"]').should('not.exist')
    cy.contains('3 day streak').parent().parent().should('contain', '1 of 3')
    cy.contains('10 perfect').parent().parent().should('contain', '1 of 10')
  })

  it('lists each week and switches between the chart and the list', () => {
    logThreeDays()
    weekly().should('contain', '5 weeks')
    cy.get('[title="W1: 1/7 perfect, 19%"]')
    weekly().contains('button', 'List').click().should('have.attr', 'aria-expanded', 'true')
    cy.contains('W1').parent().should('contain', '1/7').and('contain', '19%')
    cy.contains('W5').parent().should('contain', '0/2').and('contain', '0%')
  })

  it('opens a day on the today page from the map of the whole run', () => {
    logThreeDays()
    cy.contains('h2', 'The whole run').parent().should('contain', '2 months')
    cy.contains('h2', 'The whole run').parent().parent().within(() => {
      cy.get('button[aria-label="2026-03-12"]').should('be.disabled')
      cy.get('button').should('have.length', 30)
      cy.get('button[aria-label="2026-03-09"]').click()
    })
    cy.location('pathname').should('eq', '/tracker')
    cy.contains('#checkin-title', 'Monday, Mar 9')
    checkIn().contains('Perfect day')
  })

  it('puts a name in the heading and keeps it', () => {
    logThreeDays()
    cy.get('#dash-name').type('Asha')
    cy.contains('h1', "Asha's arc")
    cy.reload()
    cy.contains('h1', "Asha's arc")
    cy.get('#dash-name').should('have.value', 'Asha')
  })

  it('shows no past runs on a first plan', () => {
    logThreeDays()
    cy.contains('h2', 'Challenges')
    cy.contains('h2', 'Past runs').should('not.exist')
  })
})

export {}
