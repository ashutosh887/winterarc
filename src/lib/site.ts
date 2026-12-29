/**
 * The one place the product's name and address live. `vite.config.ts` reads this
 * too, so the HTML head, the sitemap and the app manifest cannot drift from the app.
 */
export const SITE = {
  name: 'WinnerArc',
  /** The name the app shipped under through 1.x, kept for search and for people looking for it. */
  formerName: 'WinterArc',
  url: 'https://winnerarc.vercel.app',
  tagline: 'Win the day. Stack the year.',
  title: 'WinnerArc: free habit tracker for the whole year, with winter arc mode',
  description: 'WinnerArc is a free habit tracker for the whole year. Pick a few daily habits, check them off, and watch the year fill in on a grid. Winter arc mode runs October to December. No account, works offline, and your data stays in your browser.',
  author: { name: 'Ashutosh Jha', alias: 'ashutosh887', url: 'https://ashutosh887.in', handle: 'ashutosh887_' },
  repo: 'https://github.com/ashutosh887/winnerarc',
} as const
