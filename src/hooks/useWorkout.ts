import { useMemo, useState } from 'react'
import type { BodyweightLog, ISODate, WorkoutDay, WorkoutExercise, WorkoutPlan, WorkoutProgress } from '@/lib/types'
import { addDays, weekdayOf } from '@/lib/date'
import {
  DEFAULT_PLAN_ID, EMPTY_PROGRESS, builtInPlan, WORKOUT_HABIT_ID, clonePlan, isPlanOrNull, isProgress, moveItem, normalizeBodyweight, normalizeProgress, workoutId,
} from '@/lib/workout'
import { track } from '@/clarity'
import type { Arc } from './useArc'
import { useLocalStorage } from './useLocalStorage'

type Notice = { dayId: string; habit: string | null }

/**
 * Rotation state for the workout page. It sits beside `useArc` and not inside
 * it because the rotation is numbered, not dated: the only thing it ever hands
 * back to the arc is one check on the training habit when a session is finished.
 */
export function useWorkout(arc: Arc) {
  const { effectiveHabits, end, hasData, setEntries, start, today } = arc
  const [custom, setCustom] = useLocalStorage<WorkoutPlan | null>('wa_workout_plan', null, isPlanOrNull)
  const [planId, setPlanId] = useLocalStorage<string | null>('wa_workout_plan_id', null, v => v === null || typeof v === 'string')
  const [stored, setStored] = useLocalStorage<WorkoutProgress>('wa_workout', EMPTY_PROGRESS, isProgress)
  const progress = useMemo(() => normalizeProgress(stored), [stored])
  const [storedBody, setStoredBody] = useLocalStorage<BodyweightLog>('wa_bodyweight', {}, isProgress)
  const bodyweight = useMemo(() => normalizeBodyweight(storedBody), [storedBody])
  /** Monday to Sunday of the week today falls in. */
  const weekDates = useMemo<ISODate[]>(() => {
    const monday = addDays(today, -((weekdayOf(today) + 6) % 7))
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  }, [today])
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [editing, setEditing] = useState(false)

  const base = builtInPlan(planId ?? DEFAULT_PLAN_ID)
  const plan = custom ?? base.plan
  const isCustom = custom !== null
  const days = plan.days
  const doneCount = days.filter(d => progress.done[d.id]).length
  const rotationDone = days.length > 0 && doneCount === days.length
  const nextDay = days.find(d => !progress.done[d.id]) ?? null
  const selectedDay = days.find(d => d.id === pickedId) ?? nextDay ?? days[days.length - 1] ?? null

  /**
   * Nobody is put on a plan they did not choose. Until one is picked the page shows the
   * chooser, unless there is already progress or a custom plan from before the chooser existed.
   */
  const started = planId !== null || custom !== null || progress.log.length > 0 || Object.keys(progress.done).length > 0

  function startPlan(id: string) {
    setPlanId(builtInPlan(id).id)
    setPickedId(null)
    setNotice(null)
    track('workout_plan_started')
  }

  /** Set only while today sits inside an arc that tracks training. */
  const linkedHabit = useMemo(() => {
    if (!hasData || today < start || today > end) return null
    return effectiveHabits.find(h => h.id === WORKOUT_HABIT_ID) ?? null
  }, [effectiveHabits, end, hasData, start, today])

  function checkedCount(day: WorkoutDay) {
    const c = progress.checks[day.id] || {}
    return day.exercises.filter(e => c[e.id]).length
  }

  function setProgress(fn: (p: WorkoutProgress) => WorkoutProgress) {
    setStored(prev => fn(normalizeProgress(prev)))
  }

  function tap() {
    try { navigator.vibrate?.(8) } catch { /* not supported */ }
  }

  function bodyweightDays(id: string): ISODate[] {
    const dates = bodyweight[id] || []
    return weekDates.filter(d => dates.includes(d))
  }

  /** Logs or clears today for one bodyweight target. Only the last ten weeks are kept. */
  function toggleBodyweight(id: string) {
    tap()
    const cutoff = addDays(today, -70)
    setStoredBody(prev => {
      const log = normalizeBodyweight(prev)
      const dates = (log[id] || []).filter(d => d >= cutoff)
      return { ...log, [id]: dates.includes(today) ? dates.filter(d => d !== today) : [...dates, today] }
    })
  }

  function toggleExercise(dayId: string, exerciseId: string) {
    if (progress.done[dayId]) return
    tap()
    setProgress(p => {
      const cur = { ...(p.checks[dayId] || {}) }
      if (cur[exerciseId]) delete cur[exerciseId]
      else cur[exerciseId] = true
      return { ...p, checks: { ...p.checks, [dayId]: cur } }
    })
  }

  function finishSession(dayId: string) {
    const day = days.find(d => d.id === dayId)
    if (!day || progress.done[dayId]) return
    setProgress(p => ({
      ...p,
      done: { ...p.done, [dayId]: today },
      log: [...p.log, { date: today, dayId, title: day.title, cycle: p.cycle }].slice(-500),
    }))
    if (linkedHabit) {
      const habitId = linkedHabit.id
      setEntries(prev => ({ ...prev, [today]: { ...(prev[today] || {}), [habitId]: true } }))
    }
    setPickedId(dayId)
    setNotice({ dayId, habit: linkedHabit?.name ?? null })
    track('workout_session_done')
  }

  /** Reopens the session. A check it put on the arc stays, because that day was trained. */
  function reopenSession(dayId: string) {
    setProgress(p => {
      const done = { ...p.done }
      delete done[dayId]
      const at = p.log.findLastIndex(l => l.dayId === dayId && l.cycle === p.cycle)
      return { ...p, done, log: at < 0 ? p.log : p.log.filter((_, i) => i !== at) }
    })
    setNotice(null)
  }

  function startNextRotation() {
    setProgress(p => ({ ...p, cycle: p.cycle + 1, done: {}, checks: {} }))
    setPickedId(null)
    setNotice(null)
    track('workout_rotation_done')
  }

  function pickDay(dayId: string) {
    setPickedId(dayId)
    setNotice(null)
  }

  function customize() {
    if (!custom) setCustom(clonePlan(base.plan, 'My plan'))
    setEditing(true)
  }

  function resetPlan() {
    setCustom(null)
    setEditing(false)
    setPickedId(null)
  }

  /** Moves to another built-in plan. The cycle starts over, the log of past sessions stays. */
  function selectPlan(id: string) {
    if (planId !== null && id === base.id) return
    setPlanId(id)
    setProgress(p => ({ ...p, cycle: 1, done: {}, checks: {} }))
    setPickedId(null)
    setNotice(null)
  }

  /** Clears the cycle, the session log and the bodyweight log. The plan and the arc are left alone. */
  function resetProgress() {
    setStored(EMPTY_PROGRESS)
    setStoredBody({})
    setPickedId(null)
    setNotice(null)
  }

  function editPlan(fn: (p: WorkoutPlan) => WorkoutPlan) {
    setCustom(prev => (prev ? fn(prev) : prev))
  }

  function editDay(dayId: string, fn: (d: WorkoutDay) => WorkoutDay) {
    editPlan(p => ({ ...p, days: p.days.map(d => (d.id === dayId ? fn(d) : d)) }))
  }

  const renamePlan = (name: string) => editPlan(p => ({ ...p, name }))
  const updateDay = (dayId: string, patch: Partial<Pick<WorkoutDay, 'title' | 'goal' | 'swaps'>>) => editDay(dayId, d => ({ ...d, ...patch }))
  const moveDay = (dayId: string, dir: -1 | 1) => editPlan(p => ({ ...p, days: moveItem(p.days, p.days.findIndex(d => d.id === dayId), dir) }))
  const removeDay = (dayId: string) => editPlan(p => ({ ...p, days: p.days.filter(d => d.id !== dayId) }))
  const addDay = () => editPlan(p => ({
    ...p,
    days: [...p.days, { id: workoutId('day'), title: '', goal: '', kind: 'strength', exercises: [{ id: workoutId('ex'), name: '', dose: '' }] }],
  }))
  const updateExercise = (dayId: string, exerciseId: string, patch: Partial<Pick<WorkoutExercise, 'name' | 'dose'>>) =>
    editDay(dayId, d => ({ ...d, exercises: d.exercises.map(e => (e.id === exerciseId ? { ...e, ...patch } : e)) }))
  const moveExercise = (dayId: string, exerciseId: string, dir: -1 | 1) =>
    editDay(dayId, d => ({ ...d, exercises: moveItem(d.exercises, d.exercises.findIndex(e => e.id === exerciseId), dir) }))
  const removeExercise = (dayId: string, exerciseId: string) =>
    editDay(dayId, d => ({ ...d, exercises: d.exercises.filter(e => e.id !== exerciseId) }))
  const addExercise = (dayId: string) =>
    editDay(dayId, d => ({ ...d, exercises: [...d.exercises, { id: workoutId('ex'), name: '', dose: '' }] }))

  return {
    plan, base, started, startPlan, isCustom, days, progress, doneCount, rotationDone, nextDay, selectedDay, linkedHabit, notice, editing,
    today, weekDates, hasBodyweight: Object.values(bodyweight).some(d => d.length > 0), bodyweightDays, toggleBodyweight,
    checkedCount, toggleExercise, finishSession, reopenSession, startNextRotation, pickDay,
    customize, resetPlan, selectPlan, resetProgress, setEditing, renamePlan, updateDay, moveDay, removeDay, addDay,
    updateExercise, moveExercise, removeExercise, addExercise,
  }
}

export type WorkoutState = ReturnType<typeof useWorkout>
