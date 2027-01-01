# Contributing

One focused change per pull request.

## Run it

```bash
npm install
npm run dev
```

## Where things live

`src/lib/types.ts` holds the domain types. `src/hooks/useArc.ts` holds all plan
state, the derived stats and the actions, and every view reads that one `arc`
object. `src/lib/date.ts` decides the three plans (entire year, partial, winter arc)
and when the winter arc is in season. `src/lib/site.ts` holds the product name and
address, and the HTML head, sitemap, `robots.txt`, `llms.txt` and manifest are all
built from it in `vite.config.ts`. `src/hooks/useWorkout.ts` does the same for the workout page, which only
reaches into the arc to tick the training habit. `src/views/` has one component
per route and `src/App.tsx` is the shell.
Put logic in the hook, not in a view.

## Stored data

Everything a person logs lives in `localStorage` under the keys in `src/lib/storage.ts`.
The day log is packed (`src/lib/log.ts`): one short string per year, one bitmask per day.
Keep it small. A change to a stored shape needs a migration in `migrateStorage`, and it must
never delete the old key before the new one is written.

## Before you push

```bash
npm run lint       # oxlint, must report 0 errors and 0 warnings
npm run typecheck  # tsc --noEmit, strict, must report 0 errors
npm run build      # must pass
npm run test:e2e   # builds, then runs the Cypress tests in Chrome, must pass
```

## Tests

The Cypress specs live in `cypress/e2e/`, one file per part of the app. They run against the
production build on port 4399, and GitHub runs them on every push.

A change to what somebody can do in the app needs a test. Four rules keep the tests steady.

- Set the date with `cy.setToday('2026-03-11')` before `cy.visit`. The app reads the real date,
  so a test without it passes today and fails in October when the winter arc opens. To move to
  another day, call it again and reload.
- Do not write a time as `7:30 AM`. The app prints times in the browser's locale, so read the
  expected text from `Intl.DateTimeFormat` the way `reminders.cy.ts` does.
- Start from a saved plan with `cy.visitWithPlan` unless the test is about setup itself.
- Find things the way a person does, by role, label or visible text. Grid days carry a
  `data-tone` attribute, which is `perfect`, `partial`, `missed`, `open`, `rest` or `future`.

The service worker is switched off in tests. It caches the whole app, so a test could run against
the build before the one you just made.

## Environment

Copy `.env.example` to `.env.local`. Everything works with it empty.

Setting `VITE_CLARITY_ID` loads Microsoft Clarity wherever the app runs, local dev included, so I can see which screens break. `initClarity` gates on the variable alone and not on the build mode, so leave it blank locally unless you mean to be recorded. Blank means no analytics call at all. It never reads habit data, which lives in browser storage Clarity cannot touch.

## Commits

Conventional commits are enforced by commitlint via a husky `commit-msg` hook.
lint-staged runs `oxlint --fix` on staged files in the `pre-commit` hook, which
then runs `npm run typecheck`. A commit that does not type-check will not land.

```
feat: add minimal template
fix: correct grid date offset
docs: update contributing guide
```

Types: `feat`, `fix`, `docs`, `refactor`, `chore`, `perf`, `test`, `build`, `ci`, `style`, `revert`.

## Adding content

Templates, resources, quotes and challenges all live in `src/config.ts`.
Add an entry there instead of editing components. Resource links must be real and reachable.
Use `lucide-react` icon names, no emoji.

### Workout plans

The built-in plans, the session rules and the bodyweight targets live in `src/lib/workout.ts`.
Add a plan to `BUILT_IN_PLANS` and it shows up in the chooser. Day ids must be unique across all
plans and must not change once shipped, because saved progress is keyed by them. Write sets and
reps as plain text in `dose`, exactly as they should read.

### Quotes have to be real

Every quote is a real line by a named person with a source anyone can check:

```ts
{ text: "...", author: "Annie Dillard", source: "The Writing Life, 1989" }
```

Do not write a quote in the app's voice, and do not reword someone else's into a
new one. An earlier in-house set had a dozen unattributed reworks of living
authors baked into a public share image, which is what this rule exists to stop.

Source from the book, a transcript, or a [Quote Investigator](https://quoteinvestigator.com)
ruling. Do not trust quote-aggregator sites: they confidently credit Mike
Murdock's line to James Clear and Will Durant's to Shaquille O'Neal. If you
cannot find a primary source, leave it out.

Keep it under about 90 characters, and do not assume the arc runs from October
to December. Anyone can set any dates, so a line about winter is wrong for half
the people reading it.

## Pull requests

Fill in the template: What, Why, How.
Add a screenshot for any UI change.
Tick the checklist: lint passes, build passes, tests pass, conventional commit title, no console errors, responsive checked.

## Issues

Open an issue for bugs and ideas, or message [@ashutosh887_](https://x.com/ashutosh887_) on X.
