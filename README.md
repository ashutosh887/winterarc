# WinnerArc

**WinnerArc v2.0.0** (previously WinterArc 1.1.1)

A free habit tracker for the whole year, with a workout plan you tick off. The winter arc is one of
its plans. Your data stays in your browser. No account, no backend, works offline.

**[Open the app](https://trywinterarc.vercel.app)** · [Changelog](https://trywinterarc.vercel.app/changelog)

![Today on a desktop](.github/screenshots/tracker.png)

## Plans

| Plan | Dates | Notes |
| --- | --- | --- |
| Entire year | January 1 to December 31, or today to December 31 | The winter arc is counted inside it from October 1 |
| Partial | 30, 60 or 90 days, or any two dates | |
| Winter arc | October 1 to December 31 | Can be started from August 17 (as a warm-up) until December 31 |

When a plan ends, the next one starts with one tap and the same habits.

## Features

**Habits**

- Check habits off each day. The grid shows the whole plan, and a missed day stays red.
- Rest days never break a streak. Past days can be filled in, future days stay locked.
- A habit added mid-plan counts from the day you add it.
- Streaks, hit rate, a ring per habit, achievements, optional reminders.

**Workout**

- Three plans: upper and lower split, push pull legs, 7-day rotation. Copy one to edit it.
- Each session is a checklist with sets and reps.
- Sessions are numbered, so a missed day restarts nothing.
- Finishing a session ticks Gym / Train for today.
- Works without a habit plan.

**Data**

- Stored in `localStorage`. Nothing is sent anywhere.
- Small on purpose: a full year of five habits is about 1 KB. The app shows the exact size.
- Export a backup (JSON), a spreadsheet (CSV) or a PNG share card. Import a backup on another device.
- Installs as an offline app.

<img src=".github/screenshots/tracker-phone.png" alt="Today on a phone" width="250" /> <img src=".github/screenshots/workout-phone.png" alt="Workout session on a phone" width="250" /> <img src=".github/screenshots/bodyweight-phone.png" alt="Bodyweight targets on a phone" width="250" />

## Run it

```bash
npm install
npm run dev
```

Before you push, run `npm run lint`, `npm run typecheck` and `npm run build`.

`.env.example` lists one optional variable, `VITE_CLARITY_ID`. Leave it blank to load no analytics.

## Code

React, TypeScript, Vite and Tailwind. No router library, no state library, no animation library.

| Path | Holds |
| --- | --- |
| `src/lib/site.ts` | Product name and address. The HTML head, sitemap, `robots.txt`, `llms.txt` and manifest are built from it |
| `src/lib/date.ts` | The three plans and the winter arc season |
| `src/lib/log.ts` | The packed day log: one string per year, one bitmask per day |
| `src/lib/storage.ts` | Storage keys, migration from 1.x, size readout |
| `src/hooks/useArc.ts` | Habit state and actions |
| `src/hooks/useWorkout.ts` | Workout state and actions |
| `src/lib/workout.ts` | The built-in workout plans |
| `src/config.ts` | Templates, resources, quotes, challenges, releases |
| `src/views/` | One component per page |
| `src/components/app/` | Header, footer, tab bar, dialogs, layout tokens |

Pages: `/`, `/tracker`, `/dashboard`, `/workout`, `/templates`, `/winter-arc`, `/resources`,
`/install`, `/changelog`, `/feedback`.

## Privacy

The app has no server. The hosted site loads Microsoft Clarity for page views and clicks, and Clarity
cannot read what you log. Forks and local dev load no analytics.

## Releases

Tagged so far: [v1.0.0 and v1.1.1](https://github.com/ashutosh887/winterarc/releases), both as
WinterArc. v2.0.0 is the rename to WinnerArc and the move to a whole year; it is on `main` and not
tagged yet. To ship a release, bump `version` in `package.json` and add an entry to `releases` in
`src/config.ts`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
