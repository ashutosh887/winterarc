import { STORE } from '../support/e2e'

const PLAN = { start: '2026-03-09', end: '2026-04-07' }
const FILE = 'winnerarc-2026-03-09_2026-04-07.json'
const DOWNLOAD = `${Cypress.config('downloadsFolder')}/${FILE}`

interface BackupFile {
  app: string
  format: number
  settings: { start: string; end: string }
  habits: { name: string }[]
  entries: Record<string, Record<string, boolean>>
}

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const dataCard = () => cy.get('section[aria-labelledby="data-title"]')

/** Two days of checks: all three habits yesterday, one of them today. */
function logTwoDays() {
  cy.setToday('2026-03-11')
  cy.visitWithPlan('/tracker', PLAN)
  cy.gridDay('2026-03-10').click()
  cy.contains('#checkin-title', 'Yesterday')
  checkIn().contains('button', 'Mark all done').click()
  checkIn().contains('button', 'Today').click()
  cy.contains('#checkin-title', 'Today')
  cy.habitRow('In bed by 11').click()
  cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 3 of 3 done')
  cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
}

function resetEverything() {
  dataCard().contains('button', 'Reset everything').click()
  cy.get('[role="dialog"][aria-label="Reset everything"]').within(() => {
    cy.contains('label', 'Export a backup first').find('input').uncheck()
    cy.contains('button', 'Reset everything').click()
  })
  cy.location('pathname').should('eq', '/')
  cy.contains('button', 'Start free')
}

describe('Backup', () => {
  it('exports a backup file that holds the plan, the habits and the checks', () => {
    logTwoDays()
    dataCard().contains('2 days logged')
    dataCard().contains('button', 'Backup (JSON)').click()

    cy.readFile(DOWNLOAD).should((backup: BackupFile) => {
      expect(backup.app).to.equal('winnerarc')
      expect(backup.format).to.equal(2)
      expect(backup.settings).to.include(PLAN)
      expect(backup.habits.map(h => h.name)).to.deep.equal(['Read 10 pages', 'Walk 30 minutes', 'In bed by 11'])
      expect(backup.entries).to.deep.equal({
        '2026-03-10': { 'habit-1': true, 'habit-2': true, 'habit-3': true },
        '2026-03-11': { 'habit-3': true },
      })
    })
  })

  it('brings the grid back after the data is cleared and the backup is imported', () => {
    logTwoDays()
    dataCard().contains('button', 'Backup (JSON)').click()
    cy.readFile(DOWNLOAD).its('app').should('equal', 'winnerarc')

    resetEverything()
    cy.stored(STORE.settings).should('be.null')
    cy.stored(STORE.habits).should('be.null')
    cy.stored(STORE.log).should('be.null')
    cy.visit('/tracker')
    cy.contains('h1', 'Nothing to track yet')
    dataCard().contains('0 days logged')

    dataCard().find('input[type="file"]').selectFile(DOWNLOAD, { force: true })
    dataCard().find('[role="alertdialog"]').should('contain', FILE).contains('button', 'Replace and import').click()

    cy.location('pathname').should('eq', '/tracker')
    cy.contains('Your arc · day 3 of 30')
    cy.gridDay('2026-03-09').should('have.attr', 'aria-label', '2026-03-09, 0 of 3 done').and('have.attr', 'data-tone', 'missed')
    cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 3 of 3 done').and('have.attr', 'data-tone', 'perfect')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done').and('have.attr', 'data-tone', 'partial')
    cy.habitRow('In bed by 11').find('input').should('be.checked')
    cy.habitRow('Read 10 pages').find('input').should('not.be.checked')
    dataCard().contains('2 days logged')
  })

  it('leaves everything alone when the import is cancelled', () => {
    logTwoDays()
    dataCard().contains('button', 'Backup (JSON)').click()
    cy.readFile(DOWNLOAD)

    cy.habitRow('Read 10 pages').click()
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 2 of 3 done')
    dataCard().find('input[type="file"]').selectFile(DOWNLOAD, { force: true })
    dataCard().find('[role="alertdialog"]').contains('button', 'Cancel').click()
    dataCard().find('[role="alertdialog"]').should('not.exist')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 2 of 3 done')
  })

  it('refuses a file that is not a backup and keeps the data', () => {
    logTwoDays()
    dataCard().find('input[type="file"]').selectFile(
      { contents: Cypress.Buffer.from('{"hello":"world"}'), fileName: 'notes.json', mimeType: 'application/json' },
      { force: true },
    )
    dataCard().find('[role="alertdialog"]').contains('button', 'Replace and import').click()
    dataCard().contains('[role="alert"]', 'That is not a WinnerArc or WinterArc export.')
    cy.gridDay('2026-03-10').should('have.attr', 'aria-label', '2026-03-10, 3 of 3 done')
    cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
  })
})
