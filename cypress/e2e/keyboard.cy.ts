const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')

/**
 * Presses a key with nothing focused. `cy.type` would click the middle of the
 * page first to focus it, and on this page that click lands on a day in the grid.
 */
const press = (key: string) => cy.get('body').trigger('keydown', { key, force: true })

describe('Keyboard and small controls', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('#checkin-title', 'Today')
  })

  it('toggles habits with the number keys', () => {
    press('1')
    cy.habitRow('Read 10 pages').find('input').should('be.checked')
    press('3')
    cy.habitRow('In bed by 11').find('input').should('be.checked')
    checkIn().contains('2 of 3 done')
    press('1')
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
    // There is no fourth habit, so the key does nothing.
    press('4')
    checkIn().contains('1 of 3 done')
  })

  it('still takes the keys after a habit is ticked with the mouse', () => {
    cy.habitRow('Read 10 pages').click()
    checkIn().contains('1 of 3 done')
    press('2')
    cy.habitRow('Walk 30 minutes').find('input').should('be.checked')
    press('ArrowLeft')
    cy.contains('#checkin-title', 'Yesterday')
  })

  it('steps through days with the arrow keys and stops at both ends', () => {
    press('ArrowLeft')
    cy.contains('#checkin-title', 'Yesterday')
    press('ArrowLeft')
    cy.contains('#checkin-title', 'Monday, Mar 9')
    press('ArrowLeft')
    cy.contains('#checkin-title', 'Monday, Mar 9')

    press('t')
    cy.contains('#checkin-title', 'Today')
    press('ArrowRight')
    cy.contains('#checkin-title', 'Today')
  })

  it('leaves the keys alone while somebody is typing', () => {
    cy.get('header nav').contains('a', 'Stats').click()
    cy.get('#dash-name').type('T1')
    cy.get('#dash-name').should('have.value', 'T1')
    cy.get('header nav').contains('a', 'Today').click()
    cy.contains('#checkin-title', 'Today')
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
  })

  it('ignores the keys while setup is open', () => {
    cy.get('header').contains('button', 'Edit plan').click()
    setup().contains('Edit your plan')
    press('1')
    press('Escape')
    setup().should('not.exist')
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
  })

  it('brings a cleared day back with undo', () => {
    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('Perfect day')
    checkIn().contains('button', 'Uncheck all').click()
    checkIn().contains('0 of 3 done')
    checkIn().contains('[role="status"]', 'Day cleared.').contains('button', 'Undo').click()

    checkIn().contains('Perfect day')
    checkIn().find('input[type="checkbox"]:checked').should('have.length', 3)
    checkIn().contains('Day cleared.').should('not.exist')
  })

  it('steps a week at a time on the week strip', () => {
    cy.setToday('2026-03-25')
    cy.reload()
    cy.get('button[aria-label="Next week"]').should('be.disabled')
    cy.get('button[aria-label="Previous week"]').click()
    cy.contains('#checkin-title', 'Wednesday, Mar 18')
    cy.get('button[aria-label="Previous week"]').click()
    cy.contains('#checkin-title', 'Wednesday, Mar 11')
    // The plan started that week, so there is no week before it.
    cy.get('button[aria-label="Previous week"]').should('be.disabled')
    cy.get('button[aria-label="Next week"]').click().click()
    cy.contains('#checkin-title', 'Today')
  })

  it('opens and closes the months of the grid', () => {
    cy.gridDay('2026-03-11')
    cy.gridDay('2026-04-01').should('not.exist')
    cy.contains('button', 'All 30 days').click()
    cy.gridDay('2026-04-01').should('be.disabled')
    cy.contains('button', 'Collapse').click()
    cy.gridDay('2026-04-01').should('not.exist')

    cy.contains('button[aria-expanded]', 'April 2026').click().should('have.attr', 'aria-expanded', 'true')
    cy.gridDay('2026-04-07').should('have.attr', 'aria-label', '2026-04-07, not yet')
  })

  it('explains how streaks are counted', () => {
    cy.contains('Rest days are skipped, so they never break it.').should('not.exist')
    cy.get('button[aria-label="How streaks are counted"]').click().should('have.attr', 'aria-expanded', 'true')
    cy.contains('Rest days are skipped, so they never break it.')
  })

  it('keeps everything when the reset is called off', () => {
    cy.habitRow('Read 10 pages').click()
    cy.contains('section[aria-labelledby="data-title"] button', 'Reset everything').click()
    cy.get('[role="dialog"][aria-label="Reset everything"]').contains('button', 'Keep it').click()
    cy.get('[role="dialog"]').should('not.exist')
    cy.habitRow('Read 10 pages').find('input').should('be.checked')
  })

  it('has a skip link as the first thing on the page', () => {
    cy.get('body a').first().should('have.attr', 'href', '#main').and('contain', 'Skip to content')
    cy.get('main#main')
  })
})

export {}
