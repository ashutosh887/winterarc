# WinterArc

[![Release](https://img.shields.io/github/v/release/ashutosh887/winterarc?color=fafafa&labelColor=18181b)](https://github.com/ashutosh887/winterarc/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-fafafa?labelColor=18181b)](LICENSE)
[![Live](https://img.shields.io/badge/live-trywinterarc.vercel.app-fafafa?labelColor=18181b)](https://trywinterarc.vercel.app)

A habit tracker for a fixed run of days, with a workout plan you tick off. Everything you log stays in
your browser. No account, no backend, works offline.

**[Open the app](https://trywinterarc.vercel.app)** · [Changelog](https://trywinterarc.vercel.app/changelog) · [Contributing](CONTRIBUTING.md)

![The tracker: daily check-in beside the grid for the whole arc](.github/screenshots/tracker.png)

## What it does

October 1 through December 31 is the winter arc, but any start and end date works. You pick a few
habits, check them off each day, and the grid keeps the record. A missed day stays red.

### Habits

- **Your dates, your habits.** Start from a template or write your own.
- **A warm-up so you never wait.** When the arc is weeks away, setup runs you from today to the day
  before it starts, then rolls you into the arc with the same habits.
- **Rest days.** Weekdays you mark as rest never count as a miss and never break a streak.
- **The whole run on one grid**, with a ring per habit, streaks, perfect days and achievements.
- **No streak repair.** You can backfill a day you forgot to log. You cannot tick a day that has not
  happened.

### Workout

- **Three plans to pick from**: an upper and lower split, push pull legs done twice, and a 7-day
  rotation. Nothing starts until you choose one.
- **Numbered sessions, not dates.** Miss a day and you carry on at the next number.
- **A checklist per session** with sets, reps, target muscles, warm-up and cardio.
- **Linked to your arc.** Finishing a session ticks Gym / Train for that day.
- **Yours to edit.** Customize copies a plan so you can rename days and change the exercises.
- **Weekly bodyweight targets** and a daily mobility block, counted in days a week.
- **Works alone.** No arc needed if workouts are all you want to track.

### Yours to keep

- **Local only.** Data lives in `localStorage` and is never sent anywhere.
- **Export** to JSON and CSV, a share card rendered to PNG in the browser, and a prompt you can paste
  into an LLM.
- **Installable.** A PWA that works with no network and updates itself without clearing your data.
- **Two optional reminders** a day, from your browser, with no push server.

<table>
  <tr>
    <td><img src=".github/screenshots/tracker-phone.png" alt="The tracker on a phone" width="260" /></td>
    <td><img src=".github/screenshots/workout-phone.png" alt="A workout session on a phone" width="260" /></td>
    <td><img src=".github/screenshots/bodyweight-phone.png" alt="Weekly bodyweight targets on a phone" width="260" /></td>
  </tr>
</table>

![A workout session: the cycle, the seven sessions and the checklist](.github/screenshots/workout.png)

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build and service worker |
| `npm run lint` | oxlint, must report nothing |
| `npm run typecheck` | `tsc --noEmit`, strict |
| `npm run preview` | Serve the build |

Copy `.env.example` to `.env.local`. It runs fine empty. Setting `VITE_CLARITY_ID` loads Microsoft
Clarity wherever the app runs, local dev included, so leave it blank unless you mean to be recorded.

## How it is built

React, TypeScript, Vite, Tailwind CSS and shadcn/ui, deployed on Vercel. There is no router
dependency and no state library: two hooks hold the state and every view reads from them.

| Path | Holds |
| --- | --- |
| `src/config.ts` | Content: templates, resources, quotes, challenges, releases |
| `src/lib/types.ts` | The domain types everything else is written against |
| `src/hooks/useArc.ts` | Arc state, derived stats and actions. Views read one `arc` object |
| `src/hooks/useWorkout.ts` | Workout state: the chosen plan, the cycle, the logs, the plan editor |
| `src/lib/workout.ts` | The built-in plans, session rules and bodyweight targets |
| `src/lib/` | Dates, routes, storage, presets, habit ids and reminder rules |
| `src/views/` | One component per route |
| `src/App.tsx` | The shell: header, menu, dialogs, footer |
| `src/components/app/Surface.tsx` | Layout tokens. Pages are built from these, not hand typed spacing |
| `src/components/ui/` | shadcn components |
| `public/` | Icons, OG image, robots.txt, sitemap.xml and `sw-notify.js` |

### Routes

Real paths. `vercel.json` rewrites every non asset path to `index.html`.

| Path | Page |
| --- | --- |
| `/` | Landing |
| `/tracker` | Daily check-in and the grid |
| `/dashboard` | Totals, weekly chart, achievements, export |
| `/workout` | Plan chooser, session checklist, bodyweight targets, plan editor |
| `/templates` | Habit templates |
| `/winter-arc` | What a winter arc is |
| `/resources` | Tools worth using |
| `/install` | Install as an app |
| `/changelog` | What changed in each version |
| `/feedback` | Feedback |

### Kept light

- Each page loads only its own code.
- The 3D scene on the landing page loads when the browser is idle, stops drawing when it is off
  screen, and is skipped on slow connections, low memory phones and reduced motion.
- The offline cache holds the app and its fonts, about 720 KB. The 3D scene and the share image are
  left out of it.

## Privacy

Habits, dates, entries, reminder times, your workout plan and your workout logs live in `localStorage`
and are never sent anywhere. There is no backend and no account.

The hosted site loads [Microsoft Clarity](https://clarity.microsoft.com) for page views, clicks and
scrolling. It cannot read your data, because that never leaves `localStorage`. It is gated behind
`VITE_CLARITY_ID`, which is set on the deployed site only, so local dev and forks load no analytics.

`vercel.json` carries the security headers. The CSP has no `script-src 'unsafe-inline'`, which is why
code that must run before the app bundle lives in `public/` and is loaded by URL. A third party script
that is not added to the CSP fails silently.

## Reminders

Two optional slots, morning and evening, stored as `HH:MM`. They use the browser notification and
your system sound.

There is no push server, so they fire only while WinterArc is open in a tab or installed as an app.
Nothing can wake a closed browser. A backgrounded tab can also be frozen by the browser, so when a
reminder time passes without one reaching you, the check-in card says so. Rest days, finished days and
a tab you are already looking at all stay quiet. On an iPhone, web notifications exist only once
WinterArc is on your home screen.

## Releases

The version is `version` in `package.json`, and the footer shows it. Notes live in two places: the
in-app [changelog](https://trywinterarc.vercel.app/changelog), which reads `releases` in
`src/config.ts`, and [GitHub releases](https://github.com/ashutosh887/winterarc/releases). Add the
entry when you bump the version.

An installed copy updates itself the next time it is opened with a connection. Saved data carries over.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). One focused change per pull request.

## License

MIT. See [LICENSE](LICENSE).
