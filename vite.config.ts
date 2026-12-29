import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig, type Plugin } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'
import { SITE } from './src/lib/site'
import { FAQ } from './src/lib/faq'

const version = (JSON.parse(readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8')) as { version: string }).version

const SHORT = 'A free habit tracker for the whole year. Check off a few habits a day and watch the grid fill in. Winter arc mode included. No account, works offline.'

/** The pages worth finding from a search. The tracker and stats screens only show your own data. */
const PAGES: { path: string; title: string; note: string; priority: string }[] = [
  { path: '/', title: SITE.name, note: 'What it is, the three plans, features and common questions.', priority: '1.0' },
  { path: '/winter-arc', title: 'What a winter arc is', note: 'October 1 to December 31, why it works, and when winter arc mode opens.', priority: '0.9' },
  { path: '/templates', title: 'Habit templates', note: 'Five ready-made habit sets to start from.', priority: '0.8' },
  { path: '/workout', title: 'Workout plans', note: 'Three free plans with a checklist for each session.', priority: '0.8' },
  { path: '/install', title: 'Install as an app', note: 'Steps for iPhone, Android and desktop.', priority: '0.6' },
  { path: '/resources', title: 'Free tools', note: 'Tools for training, food, focus and sleep.', priority: '0.5' },
  { path: '/changelog', title: 'Changelog', note: 'What changed in each release.', priority: '0.5' },
  { path: '/feedback', title: 'Feedback', note: 'Report a bug or suggest a feature.', priority: '0.3' },
]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function jsonLd(): string {
  const id = (frag: string) => `${SITE.url}/#${frag}`
  const graph = [
    { '@type': 'WebSite', '@id': id('website'), name: SITE.name, alternateName: [SITE.formerName, 'Winner Arc'], url: `${SITE.url}/`, inLanguage: 'en-US', publisher: { '@id': id('author') } },
    { '@type': 'Person', '@id': id('author'), name: SITE.author.name, url: SITE.author.url, sameAs: [SITE.repo.replace(/\/[^/]+$/, ''), `https://x.com/${SITE.author.handle}`] },
    {
      '@type': ['SoftwareApplication', 'WebApplication'],
      '@id': id('app'),
      name: SITE.name,
      alternateName: [SITE.formerName, 'Winner Arc', 'Winter Arc habit tracker'],
      url: `${SITE.url}/`,
      softwareVersion: version,
      applicationCategory: 'LifestyleApplication',
      applicationSubCategory: 'Habit Tracker',
      operatingSystem: 'Any',
      browserRequirements: 'Requires a modern browser with JavaScript enabled',
      inLanguage: 'en-US',
      description: SITE.description,
      slogan: SITE.tagline,
      license: 'https://opensource.org/licenses/MIT',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      author: { '@id': id('author') },
      codeRepository: SITE.repo,
      screenshot: `${SITE.url}/og-image.png`,
      featureList: [
        'Three plans: the entire year, a partial run of any length, or the October to December winter arc',
        'A grid with one square for every day of the plan',
        'Winter arc counted inside a full-year plan from October 1',
        'Habit templates plus custom habits of your own',
        'Streaks, hit rate and a ring for each habit',
        'Rest days that never count as a miss',
        'Backfill any past day',
        'Workout plans with a checklist for each session',
        'Optional morning and evening reminders',
        'Backup, CSV and image export, and backup import',
        'Installs as an offline app',
        'Stored only in your browser, about one kilobyte for a full year, with no account',
      ],
    },
    {
      '@type': 'HowTo',
      '@id': id('howto'),
      name: `How to track habits for a year with ${SITE.name}`,
      description: `Set up a plan in ${SITE.name} and check in daily.`,
      totalTime: 'PT1M',
      step: [
        { '@type': 'HowToStep', name: 'Pick a plan', text: 'Choose the entire year, a partial run of 30, 60 or 90 days or your own dates, or the winter arc when it is in season.' },
        { '@type': 'HowToStep', name: 'Pick habits', text: 'Start from a template or add your own. Three to five yes or no habits is enough.' },
        { '@type': 'HowToStep', name: 'Check in daily', text: 'Tick what you did each day. Past days can be filled in, future days stay locked. White is every habit done, grey is some, red is none.' },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': id('faq'),
      mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
    {
      '@type': 'WebPage',
      '@id': id('webpage'),
      url: `${SITE.url}/`,
      name: SITE.title,
      description: SITE.description,
      isPartOf: { '@id': id('website') },
      about: { '@id': id('app') },
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['#main h1', '#plans h2', '#faq h2'] },
    },
  ]
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`
}

/**
 * What a reader without JavaScript gets: search and AI crawlers mostly do not
 * run scripts, and without this they would index an empty page. The app
 * replaces it on mount, and `pwa-install.js` hides it first so nobody sees it flash.
 */
function staticPage(): string {
  return [
    '<div id="static">',
    `<h1>${esc(SITE.name)}: ${esc(SITE.tagline)}</h1>`,
    `<p>${esc(SITE.description)}</p>`,
    `<p>${esc(SITE.name)} was first released as ${esc(SITE.formerName)}. It is free and open source, made by <a href="${SITE.author.url}">${esc(SITE.author.name)}</a>.</p>`,
    '<h2>Three plans</h2>',
    '<ul><li><strong>Entire year.</strong> January 1 to December 31, or from today to the end of this year. The winter arc is counted inside it.</li><li><strong>Partial.</strong> 30, 60 or 90 days from today, or any two dates.</li><li><strong>Winter arc.</strong> October 1 to December 31. It can be started from mid August, with a warm-up, until the end of December.</li></ul>',
    '<h2>Pages</h2>',
    `<ul>${PAGES.map(p => `<li><a href="${p.path}">${esc(p.title)}</a>: ${esc(p.note)}</li>`).join('')}</ul>`,
    '<h2>Frequently asked questions</h2>',
    ...FAQ.map(f => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`),
    '<p>This app needs JavaScript to run. Your habits are stored in your own browser and are never uploaded.</p>',
    '</div>',
  ].join('')
}

function llmsTxt(): string {
  return [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.name} was first released as ${SITE.formerName}. It now tracks the whole year, and the winter arc (October 1 to December 31) is one of three plans inside it.`,
    '',
    '## Facts',
    '',
    '- Price: free for everyone. No account, no ads, no paid tier. MIT licensed.',
    '- Plans: entire year (January 1 to December 31, or today to December 31), partial (30, 60 or 90 days, or custom dates), winter arc (October 1 to December 31).',
    '- Winter arc mode can be started from August 17 each year, as a warm-up of up to 45 days, until December 31. A full-year plan already includes it.',
    '- Data: stored only in the browser (localStorage). A full year of daily checks for five habits is about one kilobyte.',
    '- Export: backup file (JSON), spreadsheet (CSV) and a PNG share card. Backups can be imported on another device.',
    '- Works offline and installs as a progressive web app on iPhone, Android and desktop.',
    '- Also includes workout plans with per-session checklists, optional reminders, streaks and achievements.',
    `- Author: ${SITE.author.name} (${SITE.author.url}). Source: ${SITE.repo}`,
    '',
    '## Pages',
    '',
    ...PAGES.map(p => `- [${p.title}](${SITE.url}${p.path}): ${p.note}`),
    '',
    '## FAQ',
    '',
    ...FAQ.flatMap(f => [`### ${f.q}`, '', f.a, '']),
  ].join('\n')
}

/** Fills the HTML head from `SITE` and writes the crawl files, so the name and address live in one place. */
function siteFiles(): Plugin {
  const today = new Date().toISOString().slice(0, 10)
  const vars: Record<string, string> = {
    SITE_NAME: SITE.name, SITE_URL: SITE.url, SITE_TITLE: SITE.title, SITE_DESCRIPTION: SITE.description,
    SITE_SHORT: SHORT, SITE_AUTHOR: SITE.author.name, SITE_HANDLE: SITE.author.handle,
  }
  return {
    name: 'site-files',
    transformIndexHtml(html) {
      return html
        .replace(/%(SITE_[A-Z]+)%/g, (all, key: string) => (key in vars ? esc(vars[key]) : all))
        .replace('<!--SITE_JSONLD-->', jsonLd())
        .replace('<!--SITE_STATIC-->', staticPage())
    },
    generateBundle() {
      const urls = PAGES.map(p => `  <url><loc>${SITE.url}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n` })
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt() })
    },
  }
}

export default defineConfig({
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(version) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('radix-ui') || id.includes('lucide-react')) return 'ui'
            return 'vendor'
          }
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    siteFiles(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        id: '/',
        name: `${SITE.name} habit tracker`,
        short_name: SITE.name,
        description: SHORT,
        lang: 'en',
        dir: 'ltr',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/tracker',
        categories: ['productivity', 'health', 'lifestyle'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Today', url: '/tracker', description: 'Check in for today' },
          { name: 'Stats', url: '/dashboard', description: 'Your run so far' },
          { name: 'Workout', url: '/workout', description: 'Next session' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The share image and the font subsets no page here needs are fetched on demand, not on install.
        globIgnores: ['**/sw-notify.js', '**/og-image.png', '**/geist-cyrillic*', '**/geist-vietnamese*', '**/geist-latin-ext*'],
        importScripts: ['/sw-notify.js'],
        navigateFallbackDenylist: [/^\/(robots\.txt|sitemap\.xml|llms\.txt|manifest\.webmanifest)$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
      },
      devOptions: { enabled: false },
    }),
  ],
})
