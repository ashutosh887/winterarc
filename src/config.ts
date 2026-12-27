import type { Challenge, Quote, Release, ResourceGroup, Template } from './lib/types'

export const site = {
  name: 'WinterArc',
  domain: 'https://trywinterarc.vercel.app',
  tagline: 'Lock in while they coast.',
  hero: 'Disappear for 90 days. Come back unrecognizable.',
  author: { name: 'Ashutosh Jha', url: 'https://ashutosh887.in', github: 'https://github.com/ashutosh887/winterarc', handle: 'ashutosh887_' },
  support: { github: 'https://github.com/ashutosh887/winterarc' },
}

/** Newest first. The first entry must match `version` in package.json. */
export const releases: Release[] = [
  {
    version: '1.1.1',
    date: '2026-12-27',
    title: 'Pick your plan',
    summary: 'The workout page now waits for you to choose, and the app does less work on your phone.',
    sections: [
      { title: 'New', items: [
        'Workout opens on a chooser. You see all three plans side by side and nothing starts until you pick one.',
        'This changelog, linked from the footer and from the update banner.',
        'The footer shows where today sits in your arc, one square a day.',
        'The tracker shows your next workout session, and marks it once today\u2019s is done.',
        'Templates link to the workout plans, and the landing page ends with a way to start.',
      ] },
      { title: 'Faster', items: [
        'The 3D scene on the landing page stops drawing once you scroll past it, and is skipped on phones with little memory.',
        'Installing for offline use downloads about 60 KB less. The share image and unused font subsets are fetched only when needed.',
        'The page no longer opens a connection to GitHub before you ask for the star count.',
      ] },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-27',
    title: 'Workout plans',
    summary: 'A second tracker beside the habit grid. It works with an arc or on its own.',
    sections: [
      { title: 'New', items: [
        'A Workout page with three plans: an upper and lower split, push pull legs done twice, and a 7-day rotation.',
        'A checklist for every session with sets, reps, target muscles, and warm-up and cardio rows.',
        'Sessions are numbered, not dated. A missed day never restarts anything.',
        'Finishing a session ticks the Gym / Train habit in your arc for that day.',
        'Customize copies a plan so you can rename days and change, add, remove and reorder exercises.',
        'A Bodyweight tab with ten weekly targets and a daily mobility block.',
        'Reset workout progress clears the cycle and the logs without touching your arc.',
      ] },
      { title: 'Changed', items: [
        'You can use WinterArc for workouts alone. The landing page and the empty tracker both offer it.',
        'The phone menu is a grouped list in place of a grid of large buttons.',
        'Workout data is part of the JSON export and is cleared by Reset everything.',
      ] },
    ],
  },
  {
    version: '1.0.1',
    date: '2026-09-02',
    title: 'Cleanup',
    summary: 'No new features. Smaller files, a steadier menu and four fixes.',
    sections: [
      { title: 'Changed', items: [
        'The phone menu became a fixed overlay, so the page no longer shifts when it opens.',
        'Each page loads only its own code.',
        'The landing scene renders again, with a flat fallback when you ask for reduced motion.',
      ] },
      { title: 'Fixed', items: [
        'The reminder switch thumb sat outside its track.',
        'Outline and danger buttons had lost their border.',
        'Reminders could fire while you were looking at the app.',
        'The 3D scene had slipped back into the offline download.',
      ] },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-09-01',
    title: 'First release',
    summary: 'A habit tracker for a fixed run of days. Your data never leaves your browser.',
    sections: [
      { title: 'Shipped', items: [
        'Set your dates and habits, then mark each day on a grid. Backfill a day you forgot. Future days stay locked.',
        'A warm-up from today when the arc is still weeks away, rolling into the arc with the same habits.',
        'Rest days that never count as a miss and never break a streak.',
        'No streak repair. A missed day stays red.',
        'Morning and evening reminders from your browser, with no push server.',
        'Rings for each habit, streaks, perfect days and achievements.',
        'A share card rendered to PNG, and export to JSON or CSV.',
        'Installs as an offline app and updates itself without clearing your data.',
      ] },
    ],
  },
]

export const resources: Record<string, ResourceGroup> = {
  workout: {
    title: 'Workout',
    items: [
      { name: 'workout.lol', url: 'https://workout.lol/', desc: 'Build a routine from the muscles you pick' },
      { name: 'DAREBEE', url: 'https://darebee.com/', desc: 'No equipment workouts, no ads' },
      { name: 'Hevy', url: 'https://hevy.com/', desc: 'Log lifts and track volume' },
      { name: 'NerdFitness', url: 'https://www.nerdfitness.com/blog/beginner-body-weight-workout-burn-fat-build-muscle/', desc: '20 minute beginner bodyweight routine' },
    ],
  },
  nutrition: {
    title: 'Nutrition',
    items: [
      { name: 'Cronometer', url: 'https://cronometer.com/', desc: 'Calories and micronutrients' },
      { name: 'MyFitnessPal', url: 'https://www.myfitnesspal.com/', desc: 'Protein and calorie logging' },
      { name: 'EatingWell meal plans', url: 'https://www.eatingwell.com/category/4288/meal-plans/', desc: 'Weekly meal plans, no account' },
    ],
  },
  focus: {
    title: 'Focus and work',
    items: [
      { name: 'Pomofocus', url: 'https://pomofocus.io/', desc: 'Pomodoro timer in the browser' },
      { name: 'Flow', url: 'https://flow.app/', desc: 'Minimal focus timer for Mac and iOS' },
      { name: 'Notion', url: 'https://www.notion.so/', desc: 'Somewhere to keep the plan' },
    ],
  },
  mind: {
    title: 'Mind',
    items: [
      { name: 'Insight Timer', url: 'https://insighttimer.com/', desc: 'Large library of guided meditations' },
      { name: 'UCLA Mindful', url: 'https://www.uclahealth.org/uclamindful/free-guided-meditations', desc: 'Guided meditations from UCLA Health' },
      { name: 'Greater Good gratitude', url: 'https://ggia.berkeley.edu/practice/gratitude_journal', desc: 'Berkeley gratitude journal practice' },
    ],
  },
  sleep: {
    title: 'Sleep',
    items: [
      { name: 'Sleep Foundation', url: 'https://www.sleepfoundation.org/how-sleep-works', desc: 'How sleep actually works' },
      { name: 'Huberman sleep toolkit', url: 'https://www.hubermanlab.com/newsletter/toolkit-for-sleep', desc: 'Protocol for falling and staying asleep' },
    ],
  },
}

export const templates: Template[] = [
  { id: 'body', name: 'Body arc', icon: 'dumbbell', habitIds: ['gym', 'steps', 'sleep', 'nutrition', 'water'], desc: 'Train. Move. Sleep. Eat clean.' },
  { id: 'mind', name: 'Mind arc', icon: 'wind', habitIds: ['meditation', 'journaling', 'reading', 'sleep', 'phone-pm'], desc: 'Calm mornings. Reading. Journaling. Phone curfew.' },
  { id: 'grind', name: 'Grind arc', icon: 'target', habitIds: ['work', 'sleep', 'gym', 'reading', 'phone-am'], desc: 'Deep work 90 min. Train. Read. No phone in the morning.' },
  { id: 'no-sugar', name: 'No sugar arc', icon: 'salad', habitIds: ['nutrition', 'protein', 'water', 'sleep', 'gym'], desc: 'No sugar or junk. Hit protein. Drink water. Sleep.' },
  { id: 'minimal', name: 'Minimal', icon: 'snowflake', habitIds: ['gym', 'sleep', 'work'], desc: 'Just three. Good place to start. Add more later.' },
]

export const challenges: Challenge[] = [
  { id: 'first', label: 'First check', icon: 'check', desc: 'Log one habit', metric: 'checks', target: 1 },
  { id: 'perfect1', label: 'Perfect day', icon: 'star', desc: 'Every habit in one day', metric: 'perfect', target: 1 },
  { id: 'streak3', label: '3 day streak', icon: 'flame', desc: 'Three perfect days in a row', metric: 'streak', target: 3 },
  { id: 'streak7', label: '7 day streak', icon: 'mountainSnow', desc: 'Seven perfect days in a row', metric: 'streak', target: 7 },
  { id: 'perfect10', label: '10 perfect', icon: 'gem', desc: 'Ten perfect days total', metric: 'perfect', target: 10 },
  { id: 'streak14', label: '14 day lock', icon: 'snowflake', desc: 'Fourteen perfect days in a row', metric: 'streak', target: 14 },
  { id: 'half', label: 'Halfway', icon: 'hourglass', desc: 'Half of all checks done', metric: 'pct', target: 50 },
  { id: 'streak30', label: '30 day forge', icon: 'gem', desc: 'Thirty perfect days in a row', metric: 'streak', target: 30 },
  { id: 'perfect30', label: '30 perfect', icon: 'crown', desc: 'Thirty perfect days total', metric: 'perfect', target: 30 },
  { id: 'complete75', label: 'Three quarters', icon: 'rocket', desc: 'Three quarters of all checks', metric: 'pct', target: 75 },
  { id: 'graduate', label: 'Graduation', icon: 'graduationcap', desc: 'Every single day perfect', metric: 'perfect', target: 0 },
]

export const quotes: Quote[] = [
  { text: "Never suffer an exception to occur till the new habit is securely rooted in your life.", author: "William James", source: "The Principles of Psychology, 1890" },
  { text: "Nothing we ever do is, in strict scientific literalness, wiped out.", author: "William James", source: "The Principles of Psychology, 1890" },
  { text: "We are spinning our own fates, good or evil, and never to be undone.", author: "William James", source: "The Principles of Psychology, 1890" },
  { text: "Every smallest stroke of virtue or of vice leaves its never so little scar.", author: "William James", source: "The Principles of Psychology, 1890" },
  { text: "A small daily task, if it be really daily, will beat the labours of a spasmodic Hercules.", author: "Anthony Trollope", source: "An Autobiography, 1883" },
  { text: "Men become builders by building and lyre-players by playing the lyre.", author: "Aristotle", source: "Nicomachean Ethics II, trans. Ross" },
  { text: "No longer talk at all about the kind of man that a good man ought to be, but be such.", author: "Marcus Aurelius", source: "Meditations X.16, trans. Long" },
  { text: "No great thing is created suddenly, any more than a bunch of grapes or a fig.", author: "Epictetus", source: "Discourses I.15" },

  { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Will Durant", source: "The Story of Philosophy, 1926" },
  { text: "How we spend our days is, of course, how we spend our lives.", author: "Annie Dillard", source: "The Writing Life, 1989" },
  { text: "Inspiration is for amateurs. The rest of us just show up and get to work.", author: "Chuck Close", source: "Esquire, 2001" },
  { text: "Habit will sustain you whether you're inspired or not.", author: "Octavia E. Butler", source: "Furor Scribendi, 1995" },
  { text: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear", source: "Atomic Habits, 2018" },
  { text: "The repetition itself becomes the important thing; it's a form of mesmerism.", author: "Haruki Murakami", source: "What I Talk About When I Talk About Running, 2007" },
  { text: "Don't quit. Suffer now and live the rest of your life as a champion.", author: "Muhammad Ali" },
]