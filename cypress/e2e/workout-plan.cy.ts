import { STORE } from '../support/e2e'

const HABIT_PLAN = { start: '2026-03-09', end: '2026-04-07' }

const session = () => cy.get('section[aria-labelledby="session-title"]')
const tab = (name: string) => cy.contains('[role="tab"]', name)
const target = (name: string) => cy.contains('h3', name).parent().parent()

function startPlan() {
  cy.visit('/workout')
  cy.contains('button', 'Start Upper and lower split').click()
  cy.contains('h1', 'Upper and lower split')
}

function finishDayOne() {
  session().contains('label', 'Barbell bench press').click()
  session().contains('button', 'Finish anyway').click()
  session().contains('[role="status"]', 'Day 1 done.')
  cy.contains('1 logged')
}

/** The app asks with the browser's own confirm box. This answers it and keeps what it asked. */
function answerConfirm(answer: boolean) {
  const asked: string[] = []
  cy.on('window:confirm', message => {
    asked.push(message)
    return answer
  })
  return asked
}

describe('Workout sessions', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
  })

  it('reopens a finished session', () => {
    startPlan()
    finishDayOne()
    session().find('input[type="checkbox"]').should('be.disabled')
    session().contains('button', 'Reopen').click()

    cy.contains('0 logged')
    cy.contains('Next up: Day 1')
    session().find('input[type="checkbox"]').should('be.enabled')
    session().contains('label', 'Barbell bench press').find('input').should('be.checked')
    session().contains('button', 'Finish anyway')
  })

  it('starts the next cycle early only after asking', () => {
    startPlan()
    finishDayOne()
    const asked = answerConfirm(true)
    cy.contains('button', 'Start the next cycle early').click()

    cy.contains('Cycle 2')
    cy.contains('Next up: Day 1')
    cy.contains('1 logged')
    session().find('input[type="checkbox"]:checked').should('have.length', 0)
    cy.wrap(asked).should('deep.equal', ['Start cycle 2 now? The sessions you have not done in this cycle are skipped.'])
  })

  it('shows the next session on the today page', () => {
    cy.visitWithPlan('/tracker', HABIT_PLAN)
    cy.contains('button', 'Add a workout plan').click()
    cy.location('pathname').should('eq', '/workout')
    cy.contains('button', 'Start Upper and lower split').click()

    cy.get('header nav').contains('a', 'Today').click()
    cy.contains('button', 'Day 1, Upper body A').should('contain', 'Next session, cycle 1').click()
    finishDayOne()
    cy.get('header nav').contains('a', 'Today').click()
    cy.contains('button', 'Day 1 done today').should('contain', 'Upper body A')
  })

  it('opens on the workout page for somebody who only tracks workouts', () => {
    startPlan()
    cy.visit('/')
    cy.location('pathname').should('eq', '/workout')
    cy.contains('h1', 'Upper and lower split')
    cy.visit('/tracker')
    cy.location('pathname').should('eq', '/workout')
  })
})

describe('Workout plans', () => {
  beforeEach(() => {
    cy.setToday('2026-03-11')
  })

  it('switches to another built-in plan', () => {
    startPlan()
    tab('Plan').click().should('have.attr', 'aria-selected', 'true')
    cy.contains('[role="radio"]', 'Upper and lower split').should('have.attr', 'aria-checked', 'true')
    cy.contains('[role="radio"]', 'Push, pull, legs').click().should('have.attr', 'aria-checked', 'true')

    cy.contains('h1', 'Push, pull, legs')
    cy.stored(STORE.workoutPlanId).should('equal', 'ppl')
    cy.reload()
    cy.contains('h1', 'Push, pull, legs')
  })

  it('asks before switching plans once a session is done, and keeps the log', () => {
    startPlan()
    finishDayOne()
    let answer = false
    const asked: string[] = []
    cy.on('window:confirm', message => {
      asked.push(message)
      return answer
    })

    tab('Plan').click()
    cy.contains('[role="radio"]', 'Push, pull, legs').click()
    cy.contains('h1', 'Upper and lower split')
    cy.wrap(asked).should('deep.equal', ['Switch plans? The new plan starts at Day 1 of cycle 1. Sessions you have logged stay in the count.'])

    cy.then(() => { answer = true })
    cy.contains('[role="radio"]', 'Push, pull, legs').click()
    cy.contains('h1', 'Push, pull, legs')
    tab('Session').click()
    cy.contains('Next up: Day 1')
    cy.contains('1 logged')
  })

  it('copies a plan to edit, keeps the edits, and deletes the copy', () => {
    startPlan()
    tab('Plan').click()
    cy.contains('button', 'Customize this plan').click()

    cy.get('input[aria-label="Plan name"]').should('have.value', 'My plan').clear().type('Home gym')
    cy.contains('h1', 'Home gym')
    cy.get('input[aria-label="Day 1 name"]').should('have.value', 'Upper body A').clear().type('Push day')
    cy.get('input[aria-label="Day 1 name"]').parent().parent().within(() => {
      cy.get('input[aria-label$=" name"][aria-label^="Exercise"]').then($before => {
        cy.contains('button', 'Add exercise').click()
        cy.get('input[aria-label$=" name"][aria-label^="Exercise"]').should('have.length', $before.length + 1).last().type('Dips')
        cy.get('input[aria-label$=" sets and reps"]').last().type('3 x 12')
      })
      cy.get('button[aria-label="Remove exercise 1"]').click()
      cy.get('input[aria-label="Exercise 1 name"]').should('have.value', 'Chest-supported row')
    })
    cy.contains('button', 'Done').click()

    tab('Session').click()
    session().contains('h2', 'Push day')
    session().contains('label', 'Dips').should('contain', '3 x 12')
    session().contains('label', 'Barbell bench press').should('not.exist')

    cy.reload()
    cy.contains('h1', 'Home gym')
    session().contains('h2', 'Push day')
    session().contains('label', 'Dips')

    const asked = answerConfirm(true)
    tab('Plan').click()
    cy.contains('button', 'Delete my plan').click()
    cy.contains('h1', 'Upper and lower split')
    cy.wrap(asked).should('deep.equal', ['Delete your plan and go back to Upper and lower split? Sessions you have logged stay.'])
    cy.stored('wa_workout_plan').should('be.null')
  })

  it('resets workout progress and leaves the habit plan alone', () => {
    cy.visitWithPlan('/workout', HABIT_PLAN)
    cy.contains('button', 'Start Upper and lower split').click()
    tab('Plan').click()
    cy.contains('button', 'Reset progress').should('be.disabled')

    tab('Session').click()
    finishDayOne()
    const asked = answerConfirm(true)
    tab('Plan').click()
    cy.contains('button', 'Reset progress').should('be.enabled').click()
    cy.wrap(asked).should('have.length', 1)
    cy.contains('button', 'Reset progress').should('be.disabled')

    tab('Session').click()
    cy.contains('0 logged')
    cy.contains('Next up: Day 1')
    session().find('input[type="checkbox"]:checked').should('have.length', 0)
    cy.contains('h1', 'Upper and lower split')
    cy.stored(STORE.settings).should('include', HABIT_PLAN)
  })
})

describe('Bodyweight targets', () => {
  it('logs a target for today, keeps it, and lets it be undone', () => {
    cy.setToday('2026-03-11')
    startPlan()
    tab('Bodyweight').click()
    cy.contains('Week of March 9')
    cy.contains(/^0 of \d+ on target$/)
    target('Push-ups').should('contain', '0 of 2 this week')

    cy.get('button[aria-label="Log Push-ups for today"]').click()
    cy.get('button[aria-label="Push-ups, logged today. Undo"]').should('have.attr', 'aria-pressed', 'true')
    target('Push-ups').should('contain', '1 of 2 this week')
    cy.contains('button', 'Log today').click()
    cy.contains('button', 'Done today').should('have.attr', 'aria-pressed', 'true')

    cy.reload()
    tab('Bodyweight').click()
    cy.get('button[aria-label="Push-ups, logged today. Undo"]').should('have.attr', 'aria-pressed', 'true')
    cy.contains('button', 'Done today')

    cy.get('button[aria-label="Push-ups, logged today. Undo"]').click()
    cy.get('button[aria-label="Log Push-ups for today"]').should('have.attr', 'aria-pressed', 'false')
    target('Push-ups').should('contain', '0 of 2 this week')
  })

  it('reaches a weekly target over two days and starts again the next week', () => {
    cy.setToday('2026-03-11')
    startPlan()
    tab('Bodyweight').click()
    cy.get('button[aria-label="Log Pull-ups for today"]').click()
    target('Pull-ups').should('contain', '1 of 2 this week')

    cy.setToday('2026-03-12')
    cy.reload()
    tab('Bodyweight').click()
    cy.get('button[aria-label="Log Pull-ups for today"]').click()
    target('Pull-ups').should('contain', 'On target')
    cy.contains(/^1 of \d+ on target$/)

    // The week runs Monday to Sunday, so the next Monday starts from nothing.
    cy.setToday('2026-03-16')
    cy.reload()
    tab('Bodyweight').click()
    cy.contains('Week of March 16')
    target('Pull-ups').should('contain', '0 of 2 this week')
    cy.contains(/^0 of \d+ on target$/)
  })
})
