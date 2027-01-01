const PLAN = { start: '2026-03-09', end: '2026-04-07' }
const DOWNLOADS = Cypress.config('downloadsFolder')
const CARD = `${DOWNLOADS}/winnerarc-day3.png`

const checkIn = () => cy.get('section[aria-labelledby="checkin-title"]')
const dataCard = () => cy.get('section[aria-labelledby="data-title"]')
const shareDialog = () => cy.get('[role="dialog"][aria-label="Share your grid"]')

/** Day three of thirty: yesterday perfect, one check today. That is four of nine checks and a streak of one. */
function logTwoDays() {
  cy.setToday('2026-03-11')
  cy.visitWithPlan('/tracker', PLAN)
  cy.gridDay('2026-03-10').click()
  cy.contains('#checkin-title', 'Yesterday')
  checkIn().contains('button', 'Mark all done').click()
  checkIn().contains('button', 'Today').click()
  cy.contains('#checkin-title', 'Today')
  cy.habitRow('In bed by 11').click()
  cy.gridDay('2026-03-11').should('have.attr', 'aria-label', '2026-03-11, 1 of 3 done')
}

function openShare() {
  cy.window().then(win => { cy.stub(win, 'open').as('open') })
  cy.contains('section[aria-labelledby="grid-title"] button', 'Share').click()
  shareDialog().contains('Day 3 of 30, 44% hit rate, streak 1.')
}

/** The text a share link carries, read back out of the address it opens. */
function sharedText(param: string) {
  return cy.get('@open').should('have.been.calledOnce').its('firstCall.args.0').then((url: string) => new URL(url).searchParams.get(param) ?? '')
}

describe('Sharing', () => {
  it('downloads the share card as a 1200 by 630 PNG', () => {
    logTwoDays()
    openShare()
    shareDialog().contains('button', 'PNG').click()

    cy.readFile(CARD, null).should((png: InstanceType<typeof Cypress.Buffer>) => {
      expect(String.fromCharCode(...png.subarray(1, 4)), 'file signature').to.equal('PNG')
      expect(png.readUInt32BE(16), 'width').to.equal(1200)
      expect(png.readUInt32BE(20), 'height').to.equal(630)
      expect(png.length, 'more than an empty canvas').to.be.greaterThan(10000)
    })
    cy.get('@open').should('not.have.been.called')
  })

  it('opens X with the numbers for the run', () => {
    logTwoDays()
    openShare()
    shareDialog().contains('button', 'X').click()

    cy.get('@open').its('firstCall.args.0').should('match', /^https:\/\/twitter\.com\/intent\/tweet\?/)
    sharedText('text').should('include', 'Day 3/30. 1 perfect days, 44% hit rate, streak 1.')
    sharedText('url').should('equal', 'https://winnerarc.vercel.app')
    // X takes text only, so the card downloads for the person to attach.
    cy.readFile(CARD, null).should('have.length.greaterThan', 10000)
  })

  it('opens WhatsApp with the numbers and the address', () => {
    logTwoDays()
    openShare()
    shareDialog().contains('button', 'WhatsApp').click()

    cy.get('@open').its('firstCall.args.0').should('match', /^https:\/\/wa\.me\/\?text=/)
    sharedText('text')
      .should('include', 'WinnerArc. Day 3/30, 44% hit rate, streak 1.')
      .and('include', 'https://winnerarc.vercel.app')
  })

  it("hands the run to the phone's own share sheet", () => {
    logTwoDays()
    cy.window().then(win => {
      const share = cy.stub().as('share').resolves()
      Object.defineProperty(win.navigator, 'share', { value: share, configurable: true })
      Object.defineProperty(win.navigator, 'canShare', { value: () => false, configurable: true })
    })
    openShare()
    shareDialog().contains('button', 'More').click()

    cy.get('@share').should('have.been.calledOnce').its('firstCall.args.0').should(payload => {
      expect(payload).to.include({ title: 'WinnerArc', url: 'https://winnerarc.vercel.app' })
      expect(payload.text).to.include('Day 3/30, 44% hit rate')
    })
    cy.get('@open').should('not.have.been.called')
  })

  it('closes with Escape, the close button or a click outside', () => {
    logTwoDays()
    openShare()
    cy.get('body').type('{esc}')
    shareDialog().should('not.exist')

    cy.contains('section[aria-labelledby="grid-title"] button', 'Share').click()
    shareDialog().find('button[aria-label="Close"]').click()
    shareDialog().should('not.exist')

    cy.contains('section[aria-labelledby="grid-title"] button', 'Share').click()
    shareDialog().click('topLeft')
    shareDialog().should('not.exist')
  })

  it('exports a spreadsheet with a row for every day of the run', () => {
    logTwoDays()
    dataCard().contains('button', 'Spreadsheet (CSV)').click()

    cy.readFile(`${DOWNLOADS}/winnerarc-2026-03-09_2026-04-07.csv`).should((csv: string) => {
      const lines = csv.split('\n')
      expect(lines, 'a header and thirty days').to.have.length(31)
      expect(lines[0]).to.equal('date,"Read 10 pages","Walk 30 minutes","In bed by 11",perfect')
      expect(lines[1]).to.equal('2026-03-09,0,0,0,0')
      expect(lines[2]).to.equal('2026-03-10,1,1,1,1')
      expect(lines[3]).to.equal('2026-03-11,0,0,1,0')
      expect(lines[30]).to.equal('2026-04-07,0,0,0,0')
    })
  })

  it('copies a prompt about the data for an assistant', () => {
    logTwoDays()
    dataCard().contains('button', 'Ask an AI about your data').click()
    dataCard().find('pre')
      .should('contain', 'Here is my habit data from 2026-03-09 to 2026-04-07.')
      .and('contain', 'Habits: Read 10 pages, Walk 30 minutes, In bed by 11.')
      .and('contain', 'Days elapsed: 3 of 30.')
      .and('contain', 'Perfect days: 1 of 3 scheduled so far (33%).')
      .and('contain', 'Checks completed so far: 44%.')
      .and('contain', 'Current streak: 1, best 1.')
  })
})

export {}
