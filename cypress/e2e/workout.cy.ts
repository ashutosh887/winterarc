import { STORE } from '../support/e2e'

const session = () => cy.get('section[aria-labelledby="session-title"]')
const exercise = (name: string) => session().contains('label', name)
const ticked = () => session().find('[role="progressbar"]')

function startPlan() {
  cy.visit('/workout')
  cy.contains('h1', 'Pick a plan to start')
  cy.contains('[role="radio"]', 'Upper and lower split').should('have.attr', 'aria-checked', 'true')
  cy.contains('button', 'Start Upper and lower split').click()
  cy.contains('h1', 'Upper and lower split')
  cy.contains('Next up: Day 1')
  session().contains('h2', 'Upper body A')
}

describe('Workout', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
  })

  it('puts nobody on a plan they did not choose', () => {
    cy.visit('/workout')
    cy.contains('h1', 'Pick a plan to start')
    cy.get('[role="radiogroup"][aria-label="Workout plan"] [role="radio"]').should('have.length', 3)
    cy.stored(STORE.workoutPlanId).should('be.null')

    cy.contains('[role="radio"]', 'Push, pull, legs').click().should('have.attr', 'aria-checked', 'true')
    cy.contains('[role="radio"]', 'Upper and lower split').should('have.attr', 'aria-checked', 'false')
    cy.contains('button', 'Start Push, pull, legs')
    cy.stored(STORE.workoutPlanId).should('be.null')
  })

  it('ticks exercises and keeps them ticked after a reload', () => {
    startPlan()
    ticked().should('have.attr', 'aria-valuenow', '0')
    session().contains('button', 'Finish session').should('be.disabled')

    exercise('Barbell bench press').click()
    exercise('Lat pulldown').click()
    exercise('Barbell bench press').find('input').should('be.checked')
    exercise('Lat pulldown').find('input').should('be.checked')
    ticked().should('have.attr', 'aria-valuenow', '2')
    session().contains('button', 'Finish anyway').should('be.enabled')

    cy.reload()
    cy.contains('h1', 'Upper and lower split')
    exercise('Barbell bench press').find('input').should('be.checked')
    exercise('Lat pulldown').find('input').should('be.checked')
    exercise('Chest-supported row').find('input').should('not.be.checked')
    session().find('input[type="checkbox"]:checked').should('have.length', 2)
    ticked().should('have.attr', 'aria-valuenow', '2')
  })

  it('unticks an exercise and remembers that too', () => {
    startPlan()
    exercise('Barbell bench press').click()
    exercise('Lat pulldown').click()
    ticked().should('have.attr', 'aria-valuenow', '2')
    exercise('Barbell bench press').click()
    ticked().should('have.attr', 'aria-valuenow', '1')

    cy.reload()
    exercise('Barbell bench press').find('input').should('not.be.checked')
    exercise('Lat pulldown').find('input').should('be.checked')
  })

  it('finishes a session and moves on to the next day', () => {
    startPlan()
    session().find('input[type="checkbox"]').each($box => { cy.wrap($box).parent('label').click() })
    session().find('input[type="checkbox"]:not(:checked)').should('have.length', 0)
    session().contains('button', 'Finish session').click()

    session().contains('[role="status"]', 'Day 1 done.')
    session().contains('Done March 11')
    cy.contains('Next up: Day 2')
    cy.contains('1 logged')
    cy.get('button[aria-label^="Day 1,"]').should('have.attr', 'aria-label').and('match', /, done$/)

    cy.reload()
    cy.contains('Next up: Day 2')
    cy.contains('1 logged')
    cy.get('button[aria-label^="Day 1,"]').should('have.attr', 'aria-label').and('match', /, done$/)
    cy.get('button[aria-label^="Day 2,"]').should('have.attr', 'aria-label').and('match', /, next$/)
  })

  it('ticks the training habit on the habit plan when a session is finished', () => {
    cy.visit('/workout', {
      onBeforeLoad(win) {
        win.localStorage.setItem(STORE.settings, JSON.stringify({ start: '2026-03-09', end: '2026-04-07', name: null, plan: 'partial', mode: 'arc', activeDays: [0, 1, 2, 3, 4, 5, 6] }))
        win.localStorage.setItem(STORE.habits, JSON.stringify([
          { id: 'gym', name: 'Gym / Train 45m', icon: 'dumbbell', tier: 'non-neg', desc: '' },
          { id: 'sleep', name: 'Sleep 7.5h / In bed 22:30', icon: 'moon', tier: 'non-neg', desc: '' },
        ]))
      },
    })
    cy.contains('button', 'Start Upper and lower split').click()
    exercise('Barbell bench press').click()
    session().contains('button', 'Finish anyway').click()
    session().contains('[role="status"]', 'Gym / Train 45m is ticked for today.')

    cy.visit('/tracker')
    cy.habitRow('Gym / Train 45m').find('input').should('be.checked')
    cy.habitRow('Sleep 7.5h / In bed 22:30').find('input').should('not.be.checked')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 2 done')
  })
})
