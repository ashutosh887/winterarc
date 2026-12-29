import { SITE } from './site'

/** One list, shown on the home page and published as FAQ structured data, so the two never drift. */
export const FAQ: { q: string; a: string }[] = [
  {
    q: `What is ${SITE.name}?`,
    a: `${SITE.name} is a free habit tracker that runs in your browser. You pick a few yes or no habits, check them off each day, and a grid shows the result for the whole year. There is no account and no server holding your data.`,
  },
  {
    q: `Is ${SITE.name} free?`,
    a: 'Yes. Every feature is free for everyone, with no account, no trial, no ads and no paid tier. The code is open source under the MIT licence.',
  },
  {
    q: 'What is a winter arc?',
    a: 'A winter arc is a fixed run from October 1 to December 31, the last 92 days of the year, used to hold a small set of daily habits while most people ease off. Here it is one of three plans, and it is already included in every full-year plan.',
  },
  {
    q: `What happened to ${SITE.formerName}?`,
    a: `${SITE.formerName} is now ${SITE.name}. It is the same app and the same author. It now tracks the whole year instead of only October to December, and the winter arc is a plan inside it that opens each season.`,
  },
  {
    q: 'Where is my data stored, and how much space does it use?',
    a: 'Everything is saved in the storage of the browser you use, on your device. A full year of daily checks for five habits takes about one kilobyte. The app shows the exact figure next to the export buttons.',
  },
  {
    q: 'Can I move my data to another phone or browser?',
    a: 'Yes. Export a backup file on one device and import it on the other. You can also export a CSV to open in any spreadsheet.',
  },
  {
    q: 'Does it work offline, and can I install it?',
    a: 'Yes. After the first visit it works without a connection, and it can be added to a phone home screen or installed on a computer like any other app.',
  },
]
