# WinterArc

A habit tracker for a fixed run of days, with a workout plan you tick off. Your data stays in your
browser. No account, no backend, works offline.

**[Open the app](https://trywinterarc.vercel.app)** · [Changelog](https://trywinterarc.vercel.app/changelog)

![The tracker](.github/screenshots/tracker.png)

## Features

**Habits**

- Set your own dates. October 1 to December 31 is the default.
- Check habits off each day. The grid shows the whole run, and a missed day stays red.
- Rest days never break a streak.
- If the arc is weeks away, a warm-up starts you today.

**Workout**

- Three plans: upper and lower split, push pull legs, 7-day rotation. Copy one to edit it.
- Each session is a checklist with sets and reps.
- Sessions are numbered, so a missed day restarts nothing.
- Finishing a session ticks Gym / Train in your arc.
- Works without an arc.

**Data**

- Stored in `localStorage`. Nothing is sent anywhere.
- Export to JSON, CSV or a PNG share card.
- Installs as an offline app.

<img src=".github/screenshots/tracker-phone.png" alt="Tracker on a phone" width="250" /> <img src=".github/screenshots/workout-phone.png" alt="Workout session on a phone" width="250" /> <img src=".github/screenshots/bodyweight-phone.png" alt="Bodyweight targets on a phone" width="250" />

## Run it

```bash
npm install
npm run dev
```

Before you push, run `npm run lint`, `npm run typecheck` and `npm run build`.

`.env.example` lists one optional variable, `VITE_CLARITY_ID`. Leave it blank to load no analytics.

## Code

React, TypeScript, Vite and Tailwind. No router library and no state library.

| Path | Holds |
| --- | --- |
| `src/config.ts` | Templates, resources, quotes, challenges, releases |
| `src/hooks/useArc.ts` | Habit state and actions |
| `src/hooks/useWorkout.ts` | Workout state and actions |
| `src/lib/workout.ts` | The built-in workout plans |
| `src/views/` | One component per page |
| `src/components/app/` | Header, footer, menu, layout tokens |

Pages: `/`, `/tracker`, `/dashboard`, `/workout`, `/templates`, `/winter-arc`, `/resources`,
`/install`, `/changelog`, `/feedback`.

## Privacy

The app has no server. The hosted site loads Microsoft Clarity for page views and clicks, and Clarity
cannot read what you log. Forks and local dev load no analytics.

## Releases

Two so far: [v1.0.0 and v1.1.1](https://github.com/ashutosh887/winterarc/releases). To ship one, bump
`version` in `package.json` and add an entry to `releases` in `src/config.ts`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
