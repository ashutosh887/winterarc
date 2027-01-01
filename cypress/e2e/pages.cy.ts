const PAGES = [
  { path: '/', heading: 'Win the day.', title: 'WinnerArc: free habit tracker for the whole year' },
  { path: '/winter-arc', heading: 'What a winter arc actually is', title: 'What a winter arc is' },
  { path: '/templates', heading: 'Start from a template', title: 'Habit templates' },
  { path: '/workout', heading: 'Pick a plan to start', title: 'Workout plans you tick off' },
  { path: '/install', heading: 'Put it on your home screen', title: 'Install WinnerArc' },
  { path: '/resources', heading: 'Tools worth using', title: 'Free tools' },
  { path: '/changelog', heading: 'What changed, and when', title: 'Changelog' },
]

describe('Public pages', () => {
  PAGES.forEach(page => {
    it(`loads ${page.path} with its heading and title and no errors`, () => {
      cy.visit(page.path, {
        onBeforeLoad(win) {
          cy.spy(win.console, 'error').as('consoleError')
          cy.spy(win.console, 'warn').as('consoleWarn')
        },
      })
      cy.get('main#main h1').should('have.length', 1).and('contain', page.heading)
      cy.title().should('include', page.title)
      cy.location('pathname').should('eq', page.path)
      cy.get('link[rel="canonical"]').should('have.attr', 'href', `https://winnerarc.vercel.app${page.path}`)
      // The plain copy of the page written for crawlers is replaced once the app mounts.
      cy.get('#static').should('not.exist')
      cy.get('@consoleError').should('not.have.been.called')
      cy.get('@consoleWarn').should('not.have.been.called')
    })
  })

  it('moves between pages from the header without loading the site again', () => {
    cy.visit('/')
    cy.window().then(win => { (win as Window & { stayedLoaded?: boolean }).stayedLoaded = true })

    cy.get('header nav').contains('a', 'Templates').click()
    cy.location('pathname').should('eq', '/templates')
    cy.contains('h1', 'Start from a template')

    cy.get('header nav').contains('a', 'Resources').click()
    cy.location('pathname').should('eq', '/resources')
    cy.contains('h1', 'Tools worth using')

    cy.get('header nav').contains('a', 'Workout').click()
    cy.location('pathname').should('eq', '/workout')
    cy.contains('h1', 'Pick a plan to start')

    cy.go('back')
    cy.location('pathname').should('eq', '/resources')
    cy.contains('h1', 'Tools worth using')
    cy.window().its('stayedLoaded').should('equal', true)
  })

  it('lists the five templates and opens setup on the one picked', () => {
    cy.visit('/templates')
    cy.get('main#main h2').should('have.length', 5)
    cy.contains('main#main h2', 'Mind arc').closest('[data-rise]').contains('button', 'Use template').click()
    cy.get('[role="dialog"][aria-label="Set up your plan"]').within(() => {
      cy.contains('h2', 'Pick your habits')
      cy.contains('button', 'Mind arc').should('have.attr', 'aria-pressed', 'true')
      cy.contains('Selected 5')
    })
  })

  it('says which version is installed on the changelog', () => {
    cy.readFile('package.json').then((pkg: { version: string }) => {
      cy.visit('/changelog')
      cy.contains(`You are on version ${pkg.version}.`)
      cy.contains('article', pkg.version).should('contain', 'Installed here')
    })
  })

  it('sends an address that does not exist to the home page', () => {
    cy.visit('/no-such-page')
    cy.location('pathname').should('eq', '/')
    cy.contains('h1', 'Win the day.')
  })

  it('serves the files search engines and assistants read', () => {
    cy.request('/robots.txt').its('body').should('include', 'Sitemap: https://winnerarc.vercel.app/sitemap.xml')
    cy.request('/sitemap.xml').its('body').should('include', '<loc>https://winnerarc.vercel.app/winter-arc</loc>')
    cy.request('/llms.txt').its('body').should('include', '# WinnerArc')
    cy.request('/manifest.webmanifest').its('body').should('include', { short_name: 'WinnerArc', start_url: '/tracker', display: 'standalone' })
  })
})

export {}
