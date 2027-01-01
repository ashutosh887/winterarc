const PAGES = [
  { path: '/', heading: 'Win the day.', title: 'WinnerArc: free habit tracker for the whole year' },
  { path: '/winter-arc', heading: 'What a winter arc actually is', title: 'What a winter arc is' },
  { path: '/templates', heading: 'Start from a template', title: 'Habit templates' },
  { path: '/workout', heading: 'Pick a plan to start', title: 'Workout plans you tick off' },
  { path: '/install', heading: 'Put it on your home screen', title: 'Install WinnerArc' },
  { path: '/resources', heading: 'Tools worth using', title: 'Free tools' },
  { path: '/changelog', heading: 'What changed, and when', title: 'Changelog' },
  { path: '/feedback', heading: 'Found a bug, want a feature', title: 'Feedback' },
]

const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1'
const ANDROID_INSTAGRAM = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UD1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Instagram 309.0.0.0'

/** Opens a page as another browser would, by changing what the page reads as its user agent. */
function visitAs(path: string, userAgent: string) {
  cy.visit(path, {
    onBeforeLoad(win) {
      Object.defineProperty(win.navigator, 'userAgent', { value: userAgent, configurable: true })
    },
  })
}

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

  it('answers the common questions on the home page, and publishes the same list', () => {
    cy.visit('/')
    cy.get('script[type="application/ld+json"]').then($script => {
      const graph = JSON.parse($script.text())['@graph'] as { '@type': string | string[]; mainEntity?: { name: string }[] }[]
      const faq = graph.find(node => node['@type'] === 'FAQPage')?.mainEntity ?? []
      expect(faq.length, 'questions in the structured data').to.be.greaterThan(5)
      cy.get('#faq details').should('have.length', faq.length)
      cy.get('#faq summary').first().should('contain', faq[0].name)
    })

    cy.get('#faq details').first().should('not.have.attr', 'open')
    cy.get('#faq details').first().find('p').should('not.be.visible')
    cy.get('#faq summary').first().click()
    cy.get('#faq details').first().should('have.attr', 'open')
    cy.get('#faq details').first().find('p').should('be.visible').and('contain', 'free habit tracker')
  })

  it('shows where the year is in the footer and starts setup from it', () => {
    cy.setToday('2026-03-11')
    cy.visit('/')
    cy.get('footer button[aria-label="2026, day 70 of 365. Set up your plan"]').should('contain', '295 left').click()
    cy.get('[role="dialog"][aria-label="Set up your plan"]').contains('h2', 'How long are you in for?')
  })

  it('shows the run in the footer once there is a plan', () => {
    cy.setToday('2026-03-11')
    cy.visitWithPlan('/templates', { start: '2026-03-09', end: '2026-04-07' })
    cy.get('footer button[aria-label="Your arc, day 3 of 30. Open today"]').should('contain', '27 left').click()
    cy.location('pathname').should('eq', '/tracker')
  })

  it('offers to install after a moment, and stays away once dismissed', () => {
    cy.visit('/')
    cy.contains('Keep it on your home screen').should('not.exist')
    cy.contains('Keep it on your home screen')
    cy.contains('button', 'Not now').click()
    cy.contains('Keep it on your home screen').should('not.exist')
    cy.window().its('sessionStorage').invoke('getItem', 'wa_install_hint').should('equal', 'dismissed')

    cy.window().then(win => { win.sessionStorage.removeItem('wa_install_hint') })
    cy.reload()
    cy.contains('button', 'Show me how').click()
    cy.location('pathname').should('eq', '/install')
    cy.contains('h1', 'Put it on your home screen')
  })

  it('gives install steps for this device on a desktop', () => {
    cy.visit('/install')
    cy.contains('Add it yourself')
    cy.contains('Your browser has not offered an install prompt on this page.')
    cy.get('#install-desktop').should('contain', 'Your device')
    cy.get('#install-ios').should('not.contain', 'Your device')
    cy.get('#install-android').should('not.contain', 'Your device')
    cy.contains('button', 'Show me the steps')
  })

  it('hands the install page to Safari from another browser on an iPhone', () => {
    visitAs('/install', IPHONE_CHROME)
    cy.contains('Open this page in Safari')
    cy.contains('You are in Chrome. On an iPhone or iPad, Safari is the browser that adds an app to the home screen.')
    cy.contains('a', 'Open in Safari').should('have.attr', 'href', 'x-safari-https://winnerarc.vercel.app/install')
    cy.get('#install-ios').should('contain', 'Your device')
  })

  it('hands the install page to Chrome from inside an app on Android', () => {
    visitAs('/install', ANDROID_INSTAGRAM)
    cy.contains('Open this page in Chrome')
    cy.contains('You are inside Instagram, which cannot add an app to your home screen. Chrome can.')
    cy.contains('a', 'Open in Chrome').should('have.attr', 'href').and('match', /^intent:\/\/winnerarc\.vercel\.app\/install#Intent;scheme=https;package=com\.android\.chrome;/)
    cy.get('#install-android').should('contain', 'Your device')
  })

  it('sends feedback to GitHub and X, with no form', () => {
    cy.visit('/feedback')
    cy.get('main#main form').should('not.exist')
    cy.contains('a', 'Open an issue').should('have.attr', 'href', 'https://github.com/ashutosh887/winnerarc/issues/new').and('have.attr', 'target', '_blank')
    cy.contains('a', 'Read CONTRIBUTING').should('have.attr', 'href', 'https://github.com/ashutosh887/winnerarc/blob/main/CONTRIBUTING.md')
    cy.contains('a', '@ashutosh887_').should('have.attr', 'href', 'https://x.com/ashutosh887_')
  })

  it('links every page from the footer', () => {
    cy.visit('/')
    const links: [string, string][] = [
      ['What is a winter arc', '/winter-arc'], ['Resources', '/resources'], ['Install as an app', '/install'],
      ['Changelog', '/changelog'], ['Feedback', '/feedback'], ['Workout', '/workout'], ['Templates', '/templates'],
    ]
    links.forEach(([label, path]) => {
      cy.get('footer').contains('a', label).click()
      cy.location('pathname').should('eq', path)
      cy.get('main#main h1').should('be.visible')
    })
  })

  it('serves the files search engines and assistants read', () => {
    cy.request('/robots.txt').its('body').should('include', 'Sitemap: https://winnerarc.vercel.app/sitemap.xml')
    cy.request('/sitemap.xml').its('body').should('include', '<loc>https://winnerarc.vercel.app/winter-arc</loc>')
    cy.request('/llms.txt').its('body').should('include', '# WinnerArc')
    cy.request('/manifest.webmanifest').its('body').should('include', { short_name: 'WinnerArc', start_url: '/tracker', display: 'standalone' })
  })
})

export {}
