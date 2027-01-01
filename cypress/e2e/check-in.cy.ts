import { STORE } from '../support/e2e'

// Monday March 9 2026 starts a 30 day plan. The tests open it on different days of that run.
const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const streakTile = () => cy.get('button[aria-label="How streaks are counted"]').parent()

/** True when the colour an element is drawn in is more red than anything else. */
function isRed($el: JQuery<HTMLElement>): boolean {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = getComputedStyle($el[0]).color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return r > 200 && r > g + 40 && r > b + 40
}

describe('Checking in', () => {
  it('keeps a ticked habit ticked after a reload', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 3 of 30')
    checkIn().contains('0 of 3 done')

    cy.habitRow('Read 10 pages').click()
    cy.habitRow('Read 10 pages').find('input').should('be.checked')
    checkIn().contains('1 of 3 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done').and('have.attr', 'data-tone', 'partial')
    cy.window().its('localStorage').invoke('getItem', STORE.log).should('be.a', 'string')

    cy.reload()
    cy.habitRow('Read 10 pages').find('input').should('be.checked')
    cy.habitRow('Walk 30 minutes').find('input').should('not.be.checked')
    cy.habitRow('In bed by 11').find('input').should('not.be.checked')
    checkIn().contains('1 of 3 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
  })

  it('unticks a habit and remembers that too', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.habitRow('Read 10 pages').click()
    cy.habitRow('Walk 30 minutes').click()
    checkIn().contains('2 of 3 done')
    cy.habitRow('Read 10 pages').click()
    checkIn().contains('1 of 3 done')

    cy.reload()
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
    cy.habitRow('Walk 30 minutes').find('input').should('be.checked')
  })

  it('marks a whole day done and calls it a perfect day', () => {
    cy.setToday('2026-03-09')
    cy.visitWithPlan('/tracker', PLAN)
    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('Perfect day')
    checkIn().find('input[type="checkbox"]').should('have.length', 3).and('be.checked')
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 3 of 3 done').and('have.attr', 'data-tone', 'perfect')
    streakTile().should('contain', '1 day').and('contain', 'best 1')

    cy.reload()
    checkIn().contains('Perfect day')
    cy.gridDay('2026-03-09').should('have.attr', 'data-tone', 'perfect')
  })

  it('shows a missed day in red once the day is over', () => {
    cy.setToday('2026-03-09')
    cy.visitWithPlan('/tracker', PLAN)
    cy.contains('Your arc · day 1 of 30')
    // Today with nothing ticked is still open. It is not a miss until the day ends.
    cy.gridDay('2026-03-09').should('have.attr', 'data-tone', 'open')

    cy.setToday('2026-03-10')
    cy.reload()
    cy.contains('Your arc · day 2 of 30')
    cy.gridDay('2026-03-09')
      .should('have.attr', 'aria-label', '2026-03-09, 0 of 3 done')
      .and('have.attr', 'data-tone', 'missed')
      .and($day => { expect(isRed($day), 'drawn in red').to.equal(true) })
    cy.gridDay('2026-03-10').should('have.attr', 'data-tone', 'open').and($day => { expect(isRed($day)).to.equal(false) })
    cy.get('[role="group"][aria-label="Pick a day"] button[aria-label="2026-03-09"]').should('have.attr', 'data-tone', 'missed')
    streakTile().should('contain', '0 days')
  })

  it('lets a past day be filled in and keeps future days locked', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/tracker', PLAN)
    cy.gridDay('2026-03-09').should('have.attr', 'data-tone', 'missed')
    cy.gridDay('2026-03-12').should('be.disabled').and('have.attr', 'aria-label', '2026-03-12, not yet')

    cy.gridDay('2026-03-09').click()
    cy.contains('#checkin-title', 'Monday, Mar 9')
    cy.habitRow('Walk 30 minutes').click()
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 1 of 3 done').and('have.attr', 'data-tone', 'partial')

    checkIn().contains('button', 'Today').click()
    cy.contains('#checkin-title', 'Today')
    cy.habitRow('Walk 30 minutes').find('input').should('not.be.checked')
  })

  it('does not break a streak over rest days', () => {
    // Weekdays only, started on Friday March 13 and opened on the Monday after.
    cy.setToday('2026-03-16')
    cy.visitWithPlan('/tracker', { start: '2026-03-13', end: '2026-04-11', activeDays: [1, 2, 3, 4, 5] })
    cy.contains('Your arc · day 4 of 30')
    cy.gridDay('2026-03-14').should('have.attr', 'aria-label', '2026-03-14, rest day').and('have.attr', 'data-tone', 'rest')
    cy.gridDay('2026-03-15').should('have.attr', 'aria-label', '2026-03-15, rest day').and('have.attr', 'data-tone', 'rest')
    streakTile().should('contain', '0 days')

    cy.gridDay('2026-03-13').click()
    cy.contains('#checkin-title', 'Friday, Mar 13')
    checkIn().contains('button', 'Mark all done').click()
    streakTile().should('contain', '1 day')

    checkIn().contains('button', 'Today').click()
    cy.contains('#checkin-title', 'Today')
    checkIn().contains('button', 'Mark all done').click()
    // Friday and Monday are both perfect, with an untouched weekend between them.
    streakTile().should('contain', '2 days').and('contain', 'best 2')

    cy.gridDay('2026-03-14').click()
    checkIn().contains('rest day')
    checkIn().contains('Rest day. Nothing is owed.')

    cy.reload()
    streakTile().should('contain', '2 days').and('contain', 'best 2')
    cy.gridDay('2026-03-14').should('have.attr', 'data-tone', 'rest')
  })

  it('breaks the same streak when the weekend is not a rest', () => {
    // The same two perfect days, on a plan that counts every day of the week.
    cy.setToday('2026-03-16')
    cy.visitWithPlan('/tracker', { start: '2026-03-13', end: '2026-04-11' })
    cy.gridDay('2026-03-13').click()
    checkIn().contains('button', 'Mark all done').click()
    checkIn().contains('button', 'Today').click()
    cy.contains('#checkin-title', 'Today')
    checkIn().contains('button', 'Mark all done').click()

    cy.gridDay('2026-03-14').should('have.attr', 'data-tone', 'missed')
    cy.gridDay('2026-03-15').should('have.attr', 'data-tone', 'missed')
    streakTile().should('contain', '1 day').and('contain', 'best 1')
  })
})
