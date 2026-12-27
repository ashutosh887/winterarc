import type { BodyweightGroup, BodyweightLog, BuiltInPlan, WorkoutDay, WorkoutExercise, WorkoutKind, WorkoutPlan, WorkoutProgress } from './types'

export const KIND_LABELS: Record<WorkoutKind, string> = {
  strength: 'Strength',
  run: 'Run',
  cardio: 'Cardio',
  recovery: 'Recovery',
}

/** The arc habit a finished session ticks, when the arc has it. */
export const WORKOUT_HABIT_ID = 'gym'

export const EMPTY_PROGRESS: WorkoutProgress = { cycle: 1, done: {}, checks: {}, log: [] }

/**
 * Sessions in every plan are numbered and followed in order, so nothing here
 * depends on a weekday. Day ids are unique across plans and stable, because
 * saved progress is keyed by them.
 */
const ROTATION_PLAN: WorkoutPlan = {
  name: '7-day rotation',
  days: [
    {
      id: 'quads',
      title: 'Quads, calves and abs',
      goal: 'Build the front of the thighs, train the calves and strengthen the abs.',
      kind: 'strength',
      exercises: [
        { id: 'treadmill-warmup', name: 'Treadmill', dose: '5–7 min', tag: 'Warm-up', note: 'Easy pace. No other cardio after leg training.' },
        { id: 'back-squat', name: 'Barbell back squat', dose: '3 × 8–10', targets: 'Quads, glutes, core', note: 'Main compound lift of the day.' },
        { id: 'leg-press', name: 'Leg press', dose: '2 × 10–12', targets: 'Quads, glutes', note: 'Feet about shoulder width.' },
        { id: 'leg-extension', name: 'Leg extension', dose: '2 × 12–15', targets: 'Quads', note: 'Controlled, no swinging.' },
        { id: 'seated-leg-curl', name: 'Seated leg curl', dose: '2 × 12–15', targets: 'Hamstrings' },
        { id: 'standing-calf-raise', name: 'Standing calf raise', dose: '3 × 12–15', targets: 'Gastrocnemius', note: 'Pause at the top, stretch at the bottom.' },
        { id: 'cable-crunch', name: 'Cable crunch', dose: '3 × 12–15', targets: 'Rectus abdominis' },
        { id: 'plank', name: 'Plank', dose: '2 × 30–45 sec', targets: 'Deep core' },
      ],
      swaps: 'Goblet squats for back squats, Bulgarian split squats for the leg press, dumbbell calf raises for the calf machine.',
    },
    {
      id: 'chest-back-a',
      title: 'Chest, back A and biceps',
      goal: 'Chest thickness, horizontal pulling strength and biceps.',
      kind: 'strength',
      exercises: [
        { id: 'bench-press', name: 'Barbell bench press', dose: '3 × 8–10', targets: 'Mid chest, triceps, front delts' },
        { id: 'incline-db-press', name: 'Incline dumbbell press', dose: '2 × 10–12', targets: 'Upper chest, front delts' },
        { id: 'chest-supported-row', name: 'Chest-supported row', dose: '3 × 10–12', targets: 'Rhomboids, mid traps, rear delts' },
        { id: 'single-arm-row', name: 'Single-arm dumbbell row', dose: '2 × 10–12 per side', targets: 'Lats, biceps' },
        { id: 'cable-fly', name: 'Cable chest fly', dose: '2 × 12–15', targets: 'Chest' },
        { id: 'db-curl', name: 'Dumbbell biceps curl', dose: '2 × 10–12', targets: 'Biceps' },
        { id: 'elliptical', name: 'Elliptical', dose: '15–20 min', tag: 'Cardio', note: 'After the weights. Moderate, you can still hold a conversation.' },
      ],
      swaps: 'Push-ups for the bench press, dumbbell floor press for the incline press, bent-over dumbbell rows for the machine row.',
    },
    {
      id: 'run',
      title: 'Run, mobility and core',
      goal: 'Cardiovascular fitness, running capacity and movement quality.',
      kind: 'run',
      exercises: [
        { id: 'easy-run', name: 'Easy run', dose: '20–30 min', targets: 'Cardiovascular endurance', note: 'Treadmill or outdoors, at a pace you can talk at. No sprints, no personal records, no other machine cardio.' },
        { id: 'dynamic-mobility', name: 'Dynamic mobility', dose: '10 min', targets: 'Hips, ankles, shoulders', steps: ['Leg swings, 10 each side', 'Hip circles, 10 each side', 'Arm circles, 15 reps', 'World’s greatest stretch, 5 each side', 'Ankle mobility, 10 each side'] },
        { id: 'dead-bug', name: 'Dead bug', dose: '2 × 12', targets: 'Deep core' },
        { id: 'bird-dog', name: 'Bird dog', dose: '2 × 10 per side', targets: 'Core, spinal stability, glutes' },
        { id: 'walking', name: 'Walking', dose: 'Your usual steps', note: 'The steps from the run count toward your daily target.' },
      ],
    },
    {
      id: 'shoulders-arms',
      title: 'Shoulders, arms and forearms',
      goal: 'All three deltoid heads, biceps, triceps and forearms.',
      kind: 'strength',
      exercises: [
        { id: 'treadmill-warmup-b', name: 'Treadmill', dose: '5 min', tag: 'Warm-up' },
        { id: 'db-shoulder-press', name: 'Dumbbell shoulder press', dose: '3 × 8–10', targets: 'Front and side delts, triceps' },
        { id: 'lateral-raise', name: 'Dumbbell lateral raise', dose: '3 × 12–15', targets: 'Side delts' },
        { id: 'reverse-pec-deck', name: 'Reverse pec deck', dose: '3 × 12–15', targets: 'Rear delts, rhomboids' },
        { id: 'preacher-curl', name: 'EZ-bar preacher curl', dose: '2 × 10–12', targets: 'Biceps', note: 'Lower it under control.' },
        { id: 'hammer-curl', name: 'Hammer curl', dose: '2 × 10–12', targets: 'Brachialis, brachioradialis' },
        { id: 'overhead-triceps', name: 'Overhead triceps extension', dose: '3 × 10–12', targets: 'Triceps long head' },
        { id: 'rope-pushdown', name: 'Rope triceps pushdown', dose: '2 × 12–15', targets: 'Triceps lateral and medial heads' },
        { id: 'reverse-wrist-curl', name: 'Reverse wrist curl', dose: '2 × 12–15', targets: 'Forearm extensors' },
        { id: 'elliptical-b', name: 'Elliptical', dose: '10–15 min', tag: 'Optional', note: 'Easy to moderate. Not an intense cardio session.' },
      ],
      swaps: 'Arnold press for the shoulder press, bent-over rear delt raises for the reverse pec deck, dumbbell curls for the preacher curl, overhead dumbbell extensions for the cable work.',
    },
    {
      id: 'posterior',
      title: 'Hamstrings, glutes, calves and abs',
      goal: 'Build the posterior chain and train the lower legs and abs.',
      kind: 'strength',
      exercises: [
        { id: 'elliptical-warmup', name: 'Elliptical', dose: '5–7 min', tag: 'Warm-up', note: 'Easy pace. No other cardio after the weights.' },
        { id: 'rdl', name: 'Romanian deadlift', dose: '3 × 8–10', targets: 'Hamstrings, glutes', note: 'Neutral back, hips pushed back.' },
        { id: 'hip-thrust', name: 'Hip thrust', dose: '3 × 10–12', targets: 'Glutes', note: 'Pause and squeeze at the top.' },
        { id: 'split-squat', name: 'Bulgarian split squat', dose: '2 × 10 per leg', targets: 'Glutes, quads', note: 'A longer stance puts more on the glutes.' },
        { id: 'lying-leg-curl', name: 'Lying leg curl', dose: '2 × 12–15', targets: 'Hamstrings' },
        { id: 'seated-calf-raise', name: 'Seated calf raise', dose: '3 × 12–15', targets: 'Soleus' },
        { id: 'hanging-knee-raise', name: 'Hanging knee raise', dose: '3 × 10–15', targets: 'Abs, hip flexors', note: 'No swinging.' },
        { id: 'side-plank', name: 'Side plank', dose: '2 × 30 sec per side', targets: 'Obliques' },
      ],
      swaps: 'Dumbbell RDLs, glute bridges, reverse lunges and sliding leg curls.',
    },
    {
      id: 'chest-back-b',
      title: 'Chest, back B and triceps',
      goal: 'Chest and back through different movement patterns, plus triceps.',
      kind: 'strength',
      exercises: [
        { id: 'incline-db-press-b', name: 'Incline dumbbell press', dose: '3 × 8–12', targets: 'Upper chest, front delts' },
        { id: 'assisted-pull-up', name: 'Assisted pull-up', dose: '3 × 8–10', targets: 'Lats, teres major, biceps' },
        { id: 'seated-cable-row', name: 'Seated cable row', dose: '3 × 10–12', targets: 'Rhomboids, mid traps, lats' },
        { id: 'db-pullover', name: 'Dumbbell pullover', dose: '2 × 12', targets: 'Lats, chest', note: 'Keep it controlled.' },
        { id: 'push-up', name: 'Push-up', dose: '2 × 12–15', targets: 'Chest, triceps, front delts' },
        { id: 'face-pull', name: 'Face pull', dose: '2 × 12–15', targets: 'Rear delts, external rotators' },
        { id: 'close-grip-push-up', name: 'Close-grip push-up', dose: '2 × 10–12', targets: 'Triceps, chest', note: 'Hands on a bench if full reps are too hard.' },
        { id: 'rowing', name: 'Rowing machine', dose: '8–12 min', tag: 'Cardio', note: 'Easy to moderate, controlled strokes, no sprinting. Your back and arms are already worked.' },
      ],
      swaps: 'Dumbbell bench press, inverted rows and single-arm dumbbell rows.',
    },
    {
      id: 'recovery',
      title: 'Recovery and light cardio',
      goal: 'Recover while you keep moving.',
      kind: 'recovery',
      exercises: [
        { id: 'easy-cardio', name: 'Easy cardio, pick one', dose: '10–30 min', note: 'Low intensity. One of these, not all of them.', steps: ['Elliptical, 15–20 min at an easy pace', 'Cycling or walking, 20–30 min', 'Rowing machine, 10 min at very low intensity'] },
        { id: 'stretching', name: 'Mobility and stretching', dose: '10–15 min', steps: ['Hip flexor stretch', 'Hamstring stretch', 'Calf stretch', 'Chest stretch', 'Shoulder mobility', 'Thoracic rotations'] },
        { id: 'easy-walk', name: 'Easy walk', dose: 'Your usual steps', tag: 'Optional', note: 'Do not force extra exercise if you are tired.' },
        { id: 'recover', name: 'Sleep, water, food', dose: 'All day', note: 'No heavy lifting. If you are tired, rest completely.' },
      ],
    },
  ],
}

const UPPER_LOWER_PLAN: WorkoutPlan = {
  name: 'Upper and lower split',
  days: [
    {
      id: 'ul-upper-a',
      title: 'Upper body A',
      goal: 'Balanced chest and back, with direct shoulder and arm work.',
      kind: 'strength',
      exercises: [
        { id: 'bench-press', name: 'Barbell bench press', dose: '3 × 6–8', targets: 'Chest, triceps, front delts' },
        { id: 'chest-supported-row', name: 'Chest-supported row', dose: '3 × 8–10', targets: 'Rhomboids, mid traps' },
        { id: 'incline-db-press', name: 'Incline dumbbell press', dose: '2 × 8–12', targets: 'Upper chest' },
        { id: 'lat-pulldown', name: 'Lat pulldown', dose: '2 × 8–12', targets: 'Lats' },
        { id: 'db-shoulder-press', name: 'Dumbbell shoulder press', dose: '2 × 8–10', targets: 'Front and side delts' },
        { id: 'lateral-raise', name: 'Dumbbell lateral raise', dose: '2 × 12–20', targets: 'Side delts' },
        { id: 'reverse-pec-deck', name: 'Reverse pec deck', dose: '2 × 12–20', targets: 'Rear delts' },
        { id: 'ez-curl', name: 'EZ-bar biceps curl', dose: '3 × 8–12', targets: 'Biceps' },
        { id: 'rope-pushdown', name: 'Rope triceps pushdown', dose: '3 × 10–15', targets: 'Triceps' },
        { id: 'farmers-carry', name: 'Farmer’s carry', dose: '2 × 30–40 m', targets: 'Forearms, grip', note: 'Rest until your grip and breathing recover.' },
      ],
    },
    {
      id: 'ul-lower-a',
      title: 'Lower body A',
      goal: 'Quads first, with hamstrings, calves and abs.',
      kind: 'strength',
      exercises: [
        { id: 'squat', name: 'Barbell squat', dose: '3 × 6–10', targets: 'Quads, glutes', note: 'Controlled. Do not trade depth or technique for weight.' },
        { id: 'leg-press', name: 'Leg press', dose: '2 × 10–12', targets: 'Quads, glutes' },
        { id: 'leg-extension', name: 'Leg extension', dose: '2 × 12–15', targets: 'Quads' },
        { id: 'seated-leg-curl', name: 'Seated leg curl', dose: '3 × 10–15', targets: 'Hamstrings' },
        { id: 'standing-calf-raise', name: 'Standing calf raise', dose: '3 × 10–15', targets: 'Gastrocnemius' },
        { id: 'cable-crunch', name: 'Cable crunch', dose: '3 × 10–15', targets: 'Rectus abdominis' },
      ],
    },
    {
      id: 'ul-run',
      title: 'Running and mobility',
      goal: 'Aerobic fitness without taking anything from the leg days.',
      kind: 'run',
      exercises: [
        { id: 'run-warmup', name: 'Easy warm-up', dose: '5 min', tag: 'Warm-up' },
        { id: 'easy-run', name: 'Easy run or run and walk', dose: '20–30 min', note: 'You can speak in short sentences. If running without a break is uncomfortable, run 2 to 3 minutes, walk 1 to 2. Not a sprint session.' },
        { id: 'run-cooldown', name: 'Cooldown', dose: '5 min' },
        { id: 'run-mobility', name: 'Mobility', dose: '5–10 min' },
      ],
    },
    {
      id: 'ul-upper-b',
      title: 'Upper body B',
      goal: 'A second round for chest, back, shoulders and arms, on different movements.',
      kind: 'strength',
      exercises: [
        { id: 'incline-machine-press', name: 'Incline machine chest press', dose: '3 × 8–12', targets: 'Upper chest' },
        { id: 'seated-cable-row', name: 'Seated cable row', dose: '3 × 8–12', targets: 'Mid back, lats' },
        { id: 'cable-fly', name: 'Cable chest fly', dose: '2 × 12–15', targets: 'Chest' },
        { id: 'assisted-pull-up', name: 'Assisted pull-up', dose: '2 × 6–10', targets: 'Lats, biceps' },
        { id: 'machine-shoulder-press', name: 'Machine shoulder press', dose: '2 × 8–12', targets: 'Front and side delts' },
        { id: 'cable-lateral-raise', name: 'Cable lateral raise', dose: '2 × 12–20', targets: 'Side delts' },
        { id: 'reverse-pec-deck', name: 'Reverse pec deck', dose: '2 × 12–20', targets: 'Rear delts' },
        { id: 'preacher-curl', name: 'Preacher curl', dose: '3 × 10–12', targets: 'Biceps' },
        { id: 'overhead-cable-triceps', name: 'Overhead cable triceps extension', dose: '3 × 10–15', targets: 'Triceps long head' },
        { id: 'farmers-carry', name: 'Farmer’s carry', dose: '2 × 30–40 m', targets: 'Forearms, grip', note: 'Rest until your grip and breathing recover.' },
      ],
    },
    {
      id: 'ul-lower-b',
      title: 'Lower body B',
      goal: 'Hamstrings and glutes first, with quads, calves and abs again.',
      kind: 'strength',
      exercises: [
        { id: 'rdl', name: 'Romanian deadlift', dose: '3 × 6–10', targets: 'Hamstrings, glutes', note: 'Neutral back, controlled range.' },
        { id: 'split-squat', name: 'Bulgarian split squat', dose: '2 × 8–10 per leg', targets: 'Glutes, quads' },
        { id: 'hip-thrust', name: 'Hip thrust', dose: '2 × 8–12', targets: 'Glutes' },
        { id: 'lying-leg-curl', name: 'Lying leg curl', dose: '2 × 10–15', targets: 'Hamstrings' },
        { id: 'leg-extension', name: 'Leg extension', dose: '2 × 12–15', targets: 'Quads' },
        { id: 'seated-calf-raise', name: 'Seated calf raise', dose: '3 × 12–15', targets: 'Soleus' },
        { id: 'hanging-knee-raise', name: 'Hanging knee raise', dose: '3 × 10–15', targets: 'Abs, hip flexors' },
      ],
    },
    {
      id: 'ul-cycle',
      title: 'Cycling and mobility',
      goal: 'Low-impact endurance at a steady effort.',
      kind: 'cardio',
      exercises: [
        { id: 'cycle-warmup', name: 'Easy cycling', dose: '5 min', tag: 'Warm-up' },
        { id: 'steady-cycle', name: 'Steady cycling', dose: '25–35 min', note: 'Moderate. Not an all-out test.' },
        { id: 'cycle-cooldown', name: 'Easy cooldown', dose: '5 min' },
        { id: 'cycle-mobility', name: 'Mobility', dose: '5–10 min' },
      ],
    },
    {
      id: 'ul-recovery',
      title: 'Recovery',
      goal: 'No weights. Easy movement only.',
      kind: 'recovery',
      exercises: [
        { id: 'easy-move', name: 'Very easy cycling or walking', dose: '10–20 min', tag: 'Optional' },
        { id: 'gentle-mobility', name: 'Gentle mobility', dose: '10 min' },
        { id: 'recover', name: 'Sleep, food, recovery', dose: 'All day', note: 'No resistance training today.' },
      ],
    },
  ],
}

const PUSH: WorkoutExercise[] = [
  { id: 'bench-press', name: 'Barbell bench press', dose: '3 × 8–10', targets: 'Mid chest, front delts, triceps' },
  { id: 'incline-db-press', name: 'Incline dumbbell press', dose: '2 × 10–12', targets: 'Upper chest, front delts' },
  { id: 'db-shoulder-press', name: 'Dumbbell shoulder press', dose: '2 × 8–10', targets: 'Front and side delts, triceps' },
  { id: 'lateral-raise', name: 'Dumbbell lateral raise', dose: '3 × 12–15', targets: 'Side delts' },
  { id: 'cable-fly', name: 'Cable chest fly', dose: '2 × 12–15', targets: 'Chest' },
  { id: 'rope-pushdown', name: 'Rope triceps pushdown', dose: '2 × 10–15', targets: 'Triceps lateral and medial heads' },
  { id: 'overhead-triceps', name: 'Overhead triceps extension', dose: '2 × 10–12', targets: 'Triceps long head' },
]

const PULL: WorkoutExercise[] = [
  { id: 'pull-up', name: 'Pull-up or assisted pull-up', dose: '3 × 6–10', targets: 'Lats, teres major, biceps' },
  { id: 'chest-supported-row', name: 'Chest-supported row', dose: '3 × 8–12', targets: 'Rhomboids, mid traps' },
  { id: 'lat-pulldown', name: 'Lat pulldown', dose: '2 × 10–12', targets: 'Lats, upper back' },
  { id: 'reverse-pec-deck', name: 'Reverse pec deck', dose: '2 × 12–15', targets: 'Rear delts' },
  { id: 'db-curl', name: 'Dumbbell biceps curl', dose: '2 × 10–12', targets: 'Biceps' },
  { id: 'hammer-curl', name: 'Hammer curl', dose: '2 × 10–12', targets: 'Brachialis, brachioradialis' },
  { id: 'reverse-wrist-curl', name: 'Reverse wrist curl', dose: '2 × 12–15', targets: 'Forearm extensors' },
]

const LEGS: WorkoutExercise[] = [
  { id: 'squat', name: 'Barbell squat', dose: '3 × 8–10', targets: 'Quads, glutes' },
  { id: 'rdl', name: 'Romanian deadlift', dose: '3 × 8–10', targets: 'Hamstrings, glutes' },
  { id: 'leg-press', name: 'Leg press', dose: '2 × 10–12', targets: 'Quads, glutes' },
  { id: 'leg-extension', name: 'Leg extension', dose: '2 × 12–15', targets: 'Quads' },
  { id: 'seated-leg-curl', name: 'Seated leg curl', dose: '2 × 10–15', targets: 'Hamstrings' },
  { id: 'standing-calf-raise', name: 'Standing calf raise', dose: '2 × 12–15', targets: 'Gastrocnemius' },
  { id: 'seated-calf-raise', name: 'Seated calf raise', dose: '2 × 12–15', targets: 'Soleus' },
  { id: 'cable-crunch', name: 'Cable crunch', dose: '2 × 12–15', targets: 'Rectus abdominis' },
  { id: 'hanging-knee-raise', name: 'Hanging knee raise', dose: '2 × 10–15', targets: 'Abs, hip flexors' },
]

const PUSH_GOAL = 'Chest development, shoulder width and triceps strength.'
const PULL_GOAL = 'Back width and thickness, biceps and grip.'
const LEGS_GOAL = 'The whole lower body and the core. No hard cardio afterwards.'

const PPL_PLAN: WorkoutPlan = {
  name: 'Push, pull, legs',
  days: [
    { id: 'ppl-push-1', title: 'Chest, shoulders and triceps', goal: PUSH_GOAL, kind: 'strength', exercises: [
      ...PUSH,
      { id: 'treadmill', name: 'Treadmill', dose: '15–20 min', tag: 'Cardio', note: 'Easy run or brisk walk after the weights. Keep it comfortable.' },
    ] },
    { id: 'ppl-pull-1', title: 'Back, biceps, rear delts and forearms', goal: PULL_GOAL, kind: 'strength', exercises: [
      { id: 'rowing-warmup', name: 'Rowing machine', dose: '5 min', tag: 'Warm-up', note: 'Easy. No sprinting.' },
      ...PULL,
    ] },
    { id: 'ppl-legs-1', title: 'Legs, glutes, calves and abs', goal: LEGS_GOAL, kind: 'strength', exercises: LEGS },
    { id: 'ppl-push-2', title: 'Chest, shoulders and triceps', goal: PUSH_GOAL, kind: 'strength', exercises: [
      ...PUSH,
      { id: 'elliptical', name: 'Elliptical', dose: '15–20 min', tag: 'Cardio', note: 'Moderate, after the weights.' },
    ] },
    { id: 'ppl-pull-2', title: 'Back, biceps, rear delts and forearms', goal: PULL_GOAL, kind: 'strength', exercises: [
      ...PULL,
      { id: 'dead-hang', name: 'Dead hang', dose: '2 × 20–30 sec', tag: 'Optional', note: 'Only if your grip and elbows feel fresh.' },
    ] },
    { id: 'ppl-legs-2', title: 'Legs, glutes, calves and abs', goal: LEGS_GOAL, kind: 'strength', exercises: LEGS },
    {
      id: 'ppl-recovery',
      title: 'Recovery',
      goal: 'No weights. Easy movement and sleep.',
      kind: 'recovery',
      exercises: [
        { id: 'easy-cardio', name: 'Elliptical or easy rowing', dose: '10–20 min' },
        { id: 'stretching', name: 'Light stretching', dose: '10 min' },
        { id: 'mobility', name: 'Mobility', dose: 'A few minutes', steps: ['Hips', 'Ankles', 'Shoulders', 'Thoracic spine'] },
        { id: 'recover', name: 'Sleep and recovery', dose: 'All day', note: 'No weight training today.' },
      ],
    },
  ],
}

/** Every plan that ships with the app. The first one is what a new visitor starts on. */
export const BUILT_IN_PLANS: BuiltInPlan[] = [
  { id: 'upper-lower', summary: 'Four strength days, a run and a ride. Every muscle group twice a week.', plan: UPPER_LOWER_PLAN },
  { id: 'ppl', summary: 'Six lifting days. Each of the three sessions done twice.', plan: PPL_PLAN },
  { id: 'rotation', summary: 'Five strength days on smaller muscle pairings, one run, one recovery day.', plan: ROTATION_PLAN },
]

export const DEFAULT_PLAN_ID = BUILT_IN_PLANS[0].id

export function builtInPlan(id: unknown): BuiltInPlan {
  return BUILT_IN_PLANS.find(p => p.id === id) ?? BUILT_IN_PLANS[0]
}

export const WORKOUT_RULES: { title: string; text: string }[] = [
  { title: 'Warm up', text: 'Five minutes of easy cardio, a few circles and swings for the joints you will train, then two or three lighter sets of your first lift.' },
  { title: 'Working sets', text: 'The sets listed are working sets. Warm-up sets are extra.' },
  { title: 'Effort', text: 'End most sets with one to three good reps left. Not every set goes to failure.' },
  { title: 'Rest', text: 'Two to three minutes between heavy compound sets, 60 to 120 seconds for isolation work.' },
  { title: 'Progression', text: 'Work up to the top of the rep range on every set. Then add a little weight and start again near the bottom.' },
  { title: 'Cardio', text: 'Keep runs and rides easy to moderate. Add minutes before you add speed, and no hard cardio after a leg day.' },
  { title: 'Recovery', text: 'If a lift keeps going backwards or a muscle is still very sore, cut sets or load for a while. Do not push through sharp pain.' },
  { title: 'Steps', text: 'Keep your daily step target. Do not add walking to make up for a missed session.' },
  { title: 'Missed sessions', text: 'Carry on with the next numbered day. Do not restart, and do not fit two days into one.' },
  { title: 'Time', text: 'Strength sessions take about 70 to 100 minutes, cardio sessions 35 to 50. Do not stretch one to fill the time you have.' },
]

/** How to use the three cardio machines the plan calls for. */
export const MACHINE_NOTES: { title: string; text: string }[] = [
  { title: 'Treadmill', text: 'Easy walking for warm-ups. Keep the faster running for the run day.' },
  { title: 'Elliptical', text: 'Low impact, steady effort, moderate resistance.' },
  { title: 'Rowing machine', text: 'Push with the legs, lean back slightly, then pull the handle to your lower chest. Return in reverse: arms, body, legs.' },
]

/**
 * Weekly bodyweight targets that sit on top of the rotation. They are counted
 * in days a week, not as a daily quota, because the gym sessions already load
 * the same muscles.
 */
export const BODYWEIGHT_GROUPS: BodyweightGroup[] = [
  {
    title: 'Main three',
    targets: [
      { id: 'push-ups', name: 'Push-ups', amount: '100', how: '4 × 25 or 5 × 20', min: 2, max: 3, skip: 'Skip on chest and shoulder days.' },
      { id: 'squats', name: 'Bodyweight squats', amount: '100', how: '4 × 25', min: 2, max: 3, skip: 'Skip on heavy leg days.' },
      { id: 'pull-ups', name: 'Pull-ups', amount: '10–15', how: 'Over 3 sets. Assisted reps count.', min: 2, max: 2 },
    ],
  },
  {
    title: 'Abs',
    targets: [
      { id: 'crunches', name: 'Crunches', amount: '30', min: 2, max: 3 },
      { id: 'leg-raises', name: 'Leg raises', amount: '15', min: 2, max: 3 },
      { id: 'plank-hold', name: 'Plank', amount: '60 sec', min: 2, max: 3 },
    ],
  },
  {
    title: 'Extras',
    targets: [
      { id: 'lunges', name: 'Lunges', amount: '20', how: 'Total, both legs.', min: 2, max: 2 },
      { id: 'glute-bridges', name: 'Glute bridges', amount: '30', min: 2, max: 2 },
      { id: 'calf-raises', name: 'Calf raises', amount: '40', min: 2, max: 3 },
      { id: 'dead-hangs', name: 'Dead hangs', amount: '2 × 20–30 sec', min: 2, max: 3 },
    ],
  },
]

/** The one block that is fine every day. Logged under this id in the bodyweight log. */
export const DAILY_MOBILITY = {
  id: 'daily-mobility',
  name: 'Daily mobility',
  amount: '5 min',
  steps: ['Arm circles, 15 each direction', 'Hip rotations, 10 each direction', 'Leg swings, 10 each leg', 'Cat-cow, 10 reps', 'Gentle mobility, 5 minutes'],
}

export function normalizeBodyweight(v: unknown): BodyweightLog {
  if (!isRecord(v)) return {}
  const out: BodyweightLog = {}
  for (const [k, dates] of Object.entries(v)) {
    if (Array.isArray(dates)) out[k] = dates.filter((d): d is string => typeof d === 'string')
  }
  return out
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function isExercise(v: unknown): v is WorkoutExercise {
  return isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.dose === 'string'
}

function isDay(v: unknown): v is WorkoutDay {
  return isRecord(v) && typeof v.id === 'string' && typeof v.title === 'string'
    && Array.isArray(v.exercises) && v.exercises.every(isExercise)
}

export function isPlanOrNull(v: unknown): boolean {
  return v === null || (isRecord(v) && Array.isArray(v.days) && v.days.every(isDay))
}

export function isProgress(v: unknown): boolean {
  return isRecord(v)
}

/** Stored progress can be older than the current shape, so every field is checked. */
export function normalizeProgress(v: unknown): WorkoutProgress {
  if (!isRecord(v)) return EMPTY_PROGRESS
  return {
    cycle: typeof v.cycle === 'number' && v.cycle >= 1 ? Math.floor(v.cycle) : 1,
    done: isRecord(v.done) ? (v.done as WorkoutProgress['done']) : {},
    checks: isRecord(v.checks) ? (v.checks as WorkoutProgress['checks']) : {},
    log: Array.isArray(v.log) ? (v.log as WorkoutProgress['log']) : [],
  }
}

export function workoutId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function clonePlan(plan: WorkoutPlan, name: string): WorkoutPlan {
  return { name, days: plan.days.map(d => ({ ...d, exercises: d.exercises.map(e => ({ ...e })) })) }
}

export function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const to = index + dir
  if (index < 0 || to < 0 || to >= list.length) return list
  const next = [...list]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}
