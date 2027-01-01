import { STORE } from '../support/e2e'

interface SavedSettings { start: string; end: string; plan: string; activeDays: number[] }
interface SavedHabit { id: string; name: string }

// A Wednesday outside the winter arc season, so the winter plan is locked and the year has 296 days left.
const TODAY = '2026-03-11'

const setup = () => cy.get('[role="dialog"][aria-label="Set up your plan"]')
// Matched from the start of the card, because the year card also says "Winter arc included".
const planCard = (title: string) => setup().contains('[role="radio"]', new RegExp(`^${title}`))

function openSetup() {
  cy.visit('/')
  cy.contains('h1', 'Win the day.')
  cy.contains('button', 'Start free').click()
  setup().contains('h2', 'How long are you in for?')
}

describe('First visit', () => {
  beforeEach(() => {
    cy.setToday(TODAY)
  })

  it('opens on the home page with nothing saved', () => {
    cy.visit('/')
    cy.contains('h1', 'Win the day.')
    cy.contains('button', 'Start free')
    cy.stored(STORE.settings).should('be.null')
    cy.stored(STORE.habits).should('be.null')

    cy.visit('/tracker')
    cy.contains('h1', 'Nothing to track yet')
  })

  it('offers the year first and keeps the winter arc locked out of season', () => {
    openSetup()
    planCard('Entire year').should('have.attr', 'aria-checked', 'true')
    planCard('Partial').should('have.attr', 'aria-checked', 'false')
    planCard('Winter arc').should('be.disabled').and('contain', 'Opens August 17')
    setup().contains('button', '2026').should('contain', '296 days left')
    setup().contains('button', '2027').should('contain', 'Jan 1 to Dec 31')
    cy.get('#arc-start').should('have.value', TODAY)
    cy.get('#arc-end').should('have.value', '2026-12-31')
  })

  const plans = [
    { name: 'the full year', card: 'Entire year', length: null, days: 296, end: '2026-12-31', plan: 'year', heading: '2026' },
    { name: '30 days', card: 'Partial', length: '30 days', days: 30, end: '2026-04-09', plan: 'partial', heading: 'Your arc' },
    { name: '60 days', card: 'Partial', length: '60 days', days: 60, end: '2026-05-09', plan: 'partial', heading: 'Your arc' },
    { name: '90 days', card: 'Partial', length: '90 days', days: 90, end: '2026-06-08', plan: 'partial', heading: 'Your arc' },
  ]

  plans.forEach(p => {
    it(`sets up ${p.name} with the starter habits`, () => {
      openSetup()
      planCard(p.card).click().should('have.attr', 'aria-checked', 'true')
      if (p.length) setup().contains('button', p.length).click()
      cy.get('#arc-start').should('have.value', TODAY)
      cy.get('#arc-end').should('have.value', p.end)
      setup().contains(`${p.days} days`)

      setup().contains('button', 'Continue').click()
      setup().contains('h2', 'Pick your habits')
      // Somebody new gets the three-habit Minimal set ticked, so Save works straight away.
      setup().contains('button', 'Minimal').should('have.attr', 'aria-pressed', 'true')
      setup().contains('Selected 3')
      setup().contains('button', 'Save · 3').click()

      setup().should('not.exist')
      cy.location('pathname').should('eq', '/tracker')
      cy.contains('#checkin-title', 'Today')
      cy.contains(`${p.heading} · day 1 of ${p.days}`)
      cy.get('section[aria-labelledby="checkin-title"] input[type="checkbox"]').should('have.length', 3).and('not.be.checked')
      cy.habitRow('Gym / Train 45m')
      cy.habitRow('Sleep 7.5h / In bed 22:30')
      cy.habitRow('Deep work 90m')
      cy.gridDay(TODAY).should('have.attr', 'aria-label', `${TODAY}, 0 of 3 done`)

      cy.stored<SavedSettings>(STORE.settings).should(saved => {
        expect(saved).to.include({ start: TODAY, end: p.end, plan: p.plan })
        expect(saved?.activeDays).to.have.length(7)
      })
      cy.stored<SavedHabit[]>(STORE.habits).should(saved => {
        expect(saved?.map(h => h.id)).to.deep.equal(['gym', 'sleep', 'work'])
      })
    })
  })

  it('takes dates of your own and counts down to a plan that starts later', () => {
    openSetup()
    cy.get('#arc-start').type('2026-04-01')
    cy.get('#arc-end').type('2026-04-14')
    planCard('Partial').should('have.attr', 'aria-checked', 'true')
    setup().contains('Your dates').parent().should('contain', '14 days')
    setup().contains('Starts in 21 days, and you can warm up until then.')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()

    cy.contains('#checkin-title', 'Your arc')
    cy.contains('Starts April 1')
    cy.stored<SavedSettings>(STORE.settings).should('include', { start: '2026-04-01', end: '2026-04-14', plan: 'partial' })
  })

  it('sets up the whole of next year', () => {
    openSetup()
    setup().contains('button', '2027').click()
    cy.get('#arc-start').should('have.value', '2027-01-01')
    cy.get('#arc-end').should('have.value', '2027-12-31')
    setup().contains('365 days')
    setup().contains('Starts in 296 days')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()
    cy.contains('#checkin-title', '2027')
    cy.contains('Starts January 1, 2027')
  })

  it('refuses a run longer than two years', () => {
    openSetup()
    cy.get('#arc-end').type('2029-01-01')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()
    setup().contains('[role="alert"]', 'Keep it under two years. Pick a closer end date.')
    cy.stored(STORE.settings).should('be.null')
  })

  it('goes back from the habits to the dates without losing either', () => {
    openSetup()
    planCard('Partial').click()
    setup().contains('button', '60 days').click()
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Body arc').click()
    setup().contains('Selected 5')
    setup().contains('button', 'Back').click()
    cy.get('#arc-end').should('have.value', '2026-05-09')
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Body arc').should('have.attr', 'aria-pressed', 'true')
    setup().contains('Selected 5')
  })

  it('saves the habits somebody picks, with one of their own', () => {
    openSetup()
    planCard('Partial').click()
    setup().contains('button', '30 days').click()
    setup().contains('button', 'Continue').click()

    setup().contains('button', 'Clear').click()
    setup().contains('Selected 0')
    setup().contains('[role="alert"]', 'Pick at least one habit to save.')
    setup().contains('button', 'Save · 0').should('be.disabled')

    setup().contains('button', '10k Steps').click().should('have.attr', 'aria-pressed', 'true')
    setup().contains('button', 'Reading 10 pages').click().should('have.attr', 'aria-pressed', 'true')
    setup().find('input[aria-label="Custom habit name"]').type('Run 5km{enter}')
    setup().contains('button', 'Run 5km').should('have.attr', 'aria-pressed', 'true')
    setup().contains('Selected 3')
    setup().contains('button', 'Save · 3').click()

    cy.location('pathname').should('eq', '/tracker')
    cy.habitRow('10k Steps')
    cy.habitRow('Reading 10 pages')
    cy.habitRow('Run 5km')
    cy.stored<SavedHabit[]>(STORE.habits).should(saved => {
      expect(saved?.map(h => h.name)).to.deep.equal(['10k Steps', 'Reading 10 pages', 'Run 5km'])
    })
  })

  it('keeps the plan after the page is closed and opened again', () => {
    openSetup()
    setup().contains('button', 'Continue').click()
    setup().contains('button', 'Save · 3').click()
    cy.contains('2026 · day 1 of 296')

    // Somebody with a plan lands on today, not on the home page.
    cy.visit('/')
    cy.location('pathname').should('eq', '/tracker')
    cy.contains('2026 · day 1 of 296')
    cy.habitRow('Deep work 90m')
  })

  it('saves nothing when setup is closed half way', () => {
    openSetup()
    setup().contains('button', 'Continue').click()
    setup().find('button[aria-label="Close"]').click()
    setup().should('not.exist')
    cy.location('pathname').should('eq', '/')
    cy.stored(STORE.settings).should('be.null')
    cy.stored(STORE.habits).should('be.null')
  })
})
