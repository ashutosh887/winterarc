# WinnerArc

**WinnerArc v2.0.0** (previously WinterArc 1.1.1)

A habit tracker for the whole year, with a workout plan you tick off. Your data stays in your
browser. No account, no backend, works offline. Free.

**[Open the app](https://winnerarc.vercel.app)** · [Changelog](https://winnerarc.vercel.app/changelog)

![Today on a desktop](.github/screenshots/tracker.png)

## Plans

| Plan | Dates |
| --- | --- |
| Entire year | January 1 to December 31, or today to December 31 |
| Partial | 30, 60 or 90 days, or two dates you choose |
| Winter arc | October 1 to December 31 |

The winter arc opens in season only. You can start one from August 17, as a warm-up, until
December 31. A year plan already has it inside, so from October 1 the same grid also counts as a
winter arc with its own streak.

When a plan ends, one tap starts the next with the same habits.

## Features

**Habits**

- Check habits off each day. The grid shows the whole plan, and a missed day stays red.
- Rest days never break a streak.
- You can fill in a past day. Future days stay locked.
- A habit added mid-plan counts from that day.
- Streaks, hit rate, a ring per habit, achievements and two optional reminders a day.

**Workout**

- Three plans. Upper and lower split, push pull legs, 7-day rotation. Copy one to edit it.
- Each session is a checklist with sets and reps.
- Sessions are numbered, so a missed day restarts nothing.
- Finishing a session ticks Gym / Train for today.
- Works without a habit plan.

**Data**

- Stored in `localStorage`. Nothing is sent anywhere.
- A year of five habits takes about 1 KB. The app shows the exact size.
- Export a backup, a CSV or a PNG share card. Import a backup on another device.
- Installs as an offline app.

<img src=".github/screenshots/tracker-phone.png" alt="Today on a phone" width="250" /> <img src=".github/screenshots/workout-phone.png" alt="Workout session on a phone" width="250" /> <img src=".github/screenshots/bodyweight-phone.png" alt="Bodyweight targets on a phone" width="250" />

## Coming from WinterArc

It is the same app with a new name. Three things changed around it.

- The address is `winnerarc.vercel.app`. `trywinterarc.vercel.app` and `trywinnerarc.vercel.app`
  redirect there.
- The repo is `ashutosh887/winnerarc`. Old GitHub links redirect.
- Browsers keep storage per address, so what you logged at the old address does not move over.
  Start a new plan at the new one.

Data from a 1.x build at the same address converts to the smaller format on first load.

## Run it

```bash
npm install
npm run dev
```

Before you push, run `npm run lint`, `npm run typecheck` and `npm run test:e2e`.

`.env.example` lists one optional variable, `VITE_CLARITY_ID`. Leave it blank to load no analytics.

## Tests

Cypress runs the app in Chrome and uses it the way a person would. The tests run against the
production build, and GitHub runs them on every push.

```bash
npm run test:e2e        # build, serve the build, run every spec
npm run test:e2e:open   # the same, in the Cypress window
```

| Spec | Checks |
| --- | --- |
| `first-visit.cy.ts` | Setup for a full year and for 30, 60 and 90 days, and the first habits |
| `check-in.cy.ts` | A tick survives a reload, a missed day turns red, rest days keep a streak |
| `backup.cy.ts` | Export a backup, reset, import it, and the grid is back |
| `workout.cy.ts` | A session checklist ticks, stays ticked and finishes |
| `pages.cy.ts` | Every public page loads with its heading and title and no console errors |
| `phone.cy.ts` | Setup and the tab bar at phone size |

The tests set the date themselves, so they give the same result on any day of the year.

## Code

React, TypeScript, Vite and Tailwind. No router library, no state library, no animation library.

| Path | Holds |
| --- | --- |
| `src/lib/site.ts` | Product name and address |
| `src/lib/date.ts` | The three plans and the winter arc season |
| `src/lib/log.ts` | The packed day log, one string per year and one bitmask per day |
| `src/lib/storage.ts` | Storage keys, migration from 1.x, size readout |
| `src/hooks/useArc.ts` | Habit state and actions |
| `src/hooks/useWorkout.ts` | Workout state and actions |
| `src/lib/workout.ts` | The built-in workout plans |
| `src/config.ts` | Templates, resources, quotes, challenges, releases |
| `src/views/` | One component per page |
| `src/components/app/` | Header, footer, tab bar, dialogs, layout tokens |
| `cypress/e2e/` | The end-to-end tests, one file per part of the app |
| `cypress/support/e2e.ts` | Test commands that set the date and start with a saved plan |

`vite.config.ts` builds the HTML head, `sitemap.xml`, `robots.txt`, `llms.txt` and the manifest
from `src/lib/site.ts`, so the name and address live in one file.

Pages: `/`, `/tracker`, `/dashboard`, `/workout`, `/templates`, `/winter-arc`, `/resources`,
`/install`, `/changelog`, `/feedback`.

## Privacy

The app has no server. The hosted site loads Microsoft Clarity for page views and clicks, and Clarity
cannot read what you log. Forks and local dev load no analytics.

## Releases

| Version | Date | What |
| --- | --- | --- |
| [v2.0.0](https://github.com/ashutosh887/winnerarc/releases/tag/v2.0.0) | Dec 29, 2026 | Renamed to WinnerArc. Runs all year. |
| [v1.1.1](https://github.com/ashutosh887/winnerarc/releases/tag/v1.1.1) | Dec 27, 2026 | Workout plans. |
| [v1.0.0](https://github.com/ashutosh887/winnerarc/releases/tag/v1.0.0) | Sep 1, 2026 | First release, as WinterArc. |

To ship one, bump `version` in `package.json` and add an entry to `releases` in `src/config.ts`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
