import { PATHS } from './routes'
import { SITE } from './site'
import type { View } from './types'

/** Title and description for each page, so a shared link and a search result name the page and not just the app. */
const META: Record<View, { title: string; description: string }> = {
  landing: { title: SITE.title, description: SITE.description },
  about: {
    title: `What a winter arc is, and when winter arc mode opens | ${SITE.name}`,
    description: 'A winter arc is October 1 to December 31 spent on a short list of daily habits. In WinnerArc it is a mode you can start from mid August, and it is part of every year plan.',
  },
  templates: {
    title: `Habit templates: body, mind, grind, no sugar, minimal | ${SITE.name}`,
    description: 'Five ready-made habit sets you can start from and edit: body, mind, grind, no sugar and a three-habit minimal set.',
  },
  resources: {
    title: `Free tools for training, food, focus and sleep | ${SITE.name}`,
    description: 'A short list of tools that are usable without paying, for workouts, nutrition, focus, meditation and sleep. No affiliate links.',
  },
  install: {
    title: `Install ${SITE.name} on your phone or computer`,
    description: `${SITE.name} installs from the browser as an offline app on iPhone, Android and desktop. Steps for each.`,
  },
  feedback: { title: `Feedback | ${SITE.name}`, description: `Report a bug or suggest a feature for ${SITE.name}.` },
  tracker: { title: `Today | ${SITE.name}`, description: SITE.description },
  dashboard: { title: `Stats | ${SITE.name}`, description: SITE.description },
  workout: {
    title: `Workout plans you tick off: upper lower, push pull legs, 7-day | ${SITE.name}`,
    description: 'Three free workout plans with a checklist for each session. Sessions are numbered, so a missed day restarts nothing. Copy one and edit it.',
  },
  changelog: { title: `Changelog | ${SITE.name}`, description: `What changed in each ${SITE.name} release.` },
}

function set(selector: string, attr: string, value: string) {
  document.querySelector(selector)?.setAttribute(attr, value)
}

export function applyMeta(view: View): void {
  const m = META[view]
  document.title = m.title
  set('meta[name="description"]', 'content', m.description)
  set('link[rel="canonical"]', 'href', SITE.url + (PATHS[view] === '/' ? '/' : PATHS[view]))
}
