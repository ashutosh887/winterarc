import { STORE } from '../support/e2e'

interface SavedHabit { id: string; name: string; since?: string }
interface SavedSettings { start: string; end: string; activeDays: number[] }

const PLAN = { start: '2026-03-09', end: '2026-04-07' }

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')

/** Opens the plan on its third day with a perfect first day, then opens setup from the header. */
function editPlan() {
  cy.setToday('2026-03-11')
  cy.visitWithPlan('/tracker', PLAN)
  cy.gridDay('2026-03-09').click()
  cy.contains('#checkin-title', 'Monday, Mar 9')
  checkIn().contains('button', 'Mark all done').click()
  cy.gridDay('2026-03-09').should('have.attr', 'data-tone', 'perfect')
  checkIn().contains('button', 'Today').click()
  cy.get('header').contains('button', 'Edit plan').click()
  setup().contains('Edit your plan')
}

describe('Editing a plan', () => {
  it('opens on the plan as it was saved', () => {
    editPlan()
    setup().contains('[role="radio"]', /^Partial/).should('have.attr', 'aria-checked', 'true')
    cy.get('#arc-start').should('have.value', '2026-03-09')
    cy.get('#arc-end').should('have.value', '2026-04-07')
    setup().contains('30 days')
    setup().contains('button', 'Continue').click()
    setup().contains('Selected 3')
    setup().contains('button', 'Read 10 pages').should('have.attr', 'aria-pressed', 'true')
  })

  it('counts a habit added half way from today, so earlier days keep their result', () => {
    editPlan()
    setup().contains('button', 'Continue').click()
    setup().contains('A habit you add now counts from today.')
    setup().find('input[aria-label="Custom habit name"]').type('Stretch')
    setup().contains('button', 'Add').click()
    setup().contains('button', 'Save · 4').click()

    setup().should('not.exist')
    cy.habitRow('Stretch')
    checkIn().contains('0 of 4 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 0 of 4 done')
    // Monday was perfect with three habits, and it still is.
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 3 of 3 done').and('have.attr', 'data-tone', 'perfect')
    cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 0 of 3 done')
    cy.stored<SavedHabit[]>(STORE.habits).should(saved => {
      expect(saved).to.have.length(4)
      expect(saved?.[3]).to.include({ name: 'Stretch', since: '2026-03-11' })
      expect(saved?.[0]).not.to.have.property('since')
    })

    cy.gridDay('2026-03-09').click()
    checkIn().find('input[type="checkbox"]').should('have.length', 3)
    cy.contains('label', 'Stretch').should('not.exist')
  })

  it('drops a habit that is unticked in setup', () => {
    editPlan()
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'In bed by 11').click().should('have.attr', 'aria-pressed', 'false')
    setup().contains('button', 'Save · 2').click()

    checkIn().find('input[type="checkbox"]').should('have.length', 2)
    cy.contains('label', 'In bed by 11').should('not.exist')
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 2 of 2 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 0 of 2 done')
  })

  it('makes the run longer without losing a day', () => {
    editPlan()
    cy.get('#arc-end').type('2026-04-30')
    setup().contains('53 days')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()

    cy.contains('Your arc · day 3 of 53')
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 3 of 3 done')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect(saved).to.include({ start: '2026-03-09', end: '2026-04-30' })
    })
    cy.stored(STORE.history).should('be.null')
  })

  it('refuses an end date that comes before the start', () => {
    editPlan()
    cy.get('#arc-end').type('2026-03-01')
    setup().contains('End date is before the start')
    setup().contains('button', 'Continue').should('be.disabled')
  })

  it('turns the weekend into rest days', () => {
    editPlan()
    setup().contains('Every day counts. Miss one and the streak resets.')
    setup().contains('button', 'Sat').click().should('have.attr', 'aria-pressed', 'false')
    setup().contains('button', 'Sun').click().should('have.attr', 'aria-pressed', 'false')
    setup().contains('5 days a week. The rest are rest days and never count as a miss.')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()

    cy.gridDay('2026-03-14').should('have.attr', 'data-tone', 'rest')
    cy.gridDay('2026-03-15').should('have.attr', 'data-tone', 'rest')
    cy.gridDay('2026-03-16').should('have.attr', 'data-tone', 'future')
    cy.stored<SavedSettings>(STORE.settings).should(saved => {
      expect([...(saved?.activeDays ?? [])].sort()).to.deep.equal([1, 2, 3, 4, 5])
    })
  })

  it('needs at least one day of the week', () => {
    editPlan()
    ;['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(day => {
      setup().contains('button', day).click()
    })
    setup().contains('Pick at least one day.')
    setup().contains('button', 'Continue').should('be.disabled')
    setup().contains('button', 'Every day').click()
    setup().contains('button', 'Continue').should('be.enabled')
  })
})
