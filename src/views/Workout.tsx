import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Bike, Check, Dumbbell, Footprints, Link2, Moon, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { useWorkout, type WorkoutState } from '@/hooks/useWorkout'
import { Disclosure } from '@/components/app/Disclosure'
import { Ring } from '@/components/app/Ring'
import { CARD, Eyebrow, INSET, Page, PageHeading, Section, buttonClass } from '@/components/app/Surface'
import { Input } from '@/components/ui/input'
import { BODYWEIGHT_GROUPS, BUILT_IN_PLANS, DAILY_MOBILITY, KIND_LABELS, MACHINE_NOTES, WORKOUT_RULES } from '@/lib/workout'
import type { BodyweightTarget, WorkoutDay, WorkoutExercise, WorkoutKind } from '@/lib/types'
import { cn } from '@/lib/utils'

type Tab = 'session' | 'bodyweight' | 'plan'

const TABS: { id: Tab; label: string }[] = [
  { id: 'session', label: 'Session' },
  { id: 'bodyweight', label: 'Bodyweight' },
  { id: 'plan', label: 'Plan' },
]
const KIND_ICONS: Record<WorkoutKind, typeof Dumbbell> = { strength: Dumbbell, run: Footprints, cardio: Bike, recovery: Moon }
const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const ICON_BUTTON = 'w-11 h-11 shrink-0 grid place-items-center rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-500'
const TAG = 'shrink-0 rounded-full border px-1.5 py-px text-[10px] font-mono leading-4'

function dayTitle(day: WorkoutDay) { return day.title.trim() || 'Untitled session' }
function kindLabel(day: WorkoutDay) { return KIND_LABELS[day.kind] ?? 'Session' }
function exerciseName(e: WorkoutExercise) { return e.name.trim() || 'Unnamed exercise' }
function perWeek(t: BodyweightTarget) { return t.min === t.max ? `${t.min} days a week` : `${t.min} to ${t.max} days a week` }

export function Workout({ arc }: { arc: Arc }) {
  const w = useWorkout(arc)
  const [tab, setTab] = useState<Tab>('session')
  if (!w.started) return <StartStep w={w} />
  return (
    <Page app>
      <PageHeading
        icon={Dumbbell}
        eyebrow="Workout"
        title={w.plan.name.trim() || 'Workout plan'}
        actions={
          <div role="tablist" aria-label="Workout views" className="flex w-full sm:w-auto rounded-full border border-zinc-800 bg-zinc-900 p-1">
            {TABS.map(t => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn('flex-1 sm:flex-none h-10 px-4 rounded-full text-[13px] font-semibold transition', tab === t.id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white')}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />
      {tab === 'session' && <SessionTab arc={arc} w={w} openPlan={() => setTab('plan')} />}
      {tab === 'bodyweight' && <BodyweightTab arc={arc} w={w} />}
      {tab === 'plan' && <PlanTab w={w} />}
    </Page>
  )
}

function dayMix(days: WorkoutDay[]) {
  const count = (k: WorkoutKind) => days.filter(d => d.kind === k).length
  const cardio = count('run') + count('cardio')
  return [
    `${count('strength')} strength`,
    cardio ? `${cardio} cardio` : null,
    `${count('recovery')} recovery`,
  ].filter(Boolean).join(' · ')
}

function StartStep({ w }: { w: WorkoutState }) {
  const [choice, setChoice] = useState(BUILT_IN_PLANS[0].id)
  const chosen = BUILT_IN_PLANS.find(b => b.id === choice) ?? BUILT_IN_PLANS[0]
  return (
    <Page app>
      <PageHeading
        icon={Dumbbell}
        eyebrow="Workout"
        title="Pick a plan to start"
        subtitle="Sessions are numbered, not tied to weekdays. Miss a day and you pick up at the next number. You can switch plans or edit one later."
      />
      <div role="radiogroup" aria-label="Workout plan" className="mt-6 grid lg:grid-cols-3 gap-3 sm:gap-4">
        {BUILT_IN_PLANS.map((b, bi) => {
          const on = b.id === choice
          return (
            <button
              key={b.id}
              role="radio"
              aria-checked={on}
              onClick={() => setChoice(b.id)}
              className={cn(CARD, 'p-4 sm:p-5 text-left transition', on ? 'border-white ring-1 ring-white' : 'hover:border-zinc-700')}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-[11px] font-mono tracking-widest text-zinc-500">{bi === 0 ? 'Recommended' : `${b.plan.days.length} days`}</span>
                  <span className="mt-1 block text-[17px] font-bold tracking-tight text-white">{b.plan.name}</span>
                </span>
                <span className={cn('mt-0.5 w-6 h-6 shrink-0 rounded-full grid place-items-center border', on ? 'bg-white border-white text-zinc-900' : 'border-zinc-700 text-transparent')}><Check size={14} /></span>
              </span>
              <span className="mt-2 block text-[13px] leading-5 text-zinc-400">{b.summary}</span>
              <span className="mt-3 block text-[11px] font-mono text-zinc-500">{dayMix(b.plan.days)}</span>
              <span className="mt-3 block border-t border-zinc-800 pt-3 space-y-1.5">
                {b.plan.days.map((d, i) => (
                  <span key={d.id} className="flex items-baseline gap-2.5 text-[13px] leading-5">
                    <span className="w-4 shrink-0 font-mono text-[11px] text-zinc-600 tabular-nums">{i + 1}</span>
                    <span className="min-w-0 text-zinc-300">{dayTitle(d)}</span>
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="sticky bottom-[var(--tabbar)] z-10 -mx-5 sm:mx-0 mt-4 px-5 sm:px-0 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-zinc-950/95 backdrop-blur border-t border-zinc-800 sm:border-0 sm:bg-transparent sm:backdrop-blur-none flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-2">
        <button onClick={() => w.startPlan(chosen.id)} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
          Start {chosen.plan.name} <ArrowRight size={15} />
        </button>
        <span className="hidden sm:block text-[12px] leading-5 text-zinc-500">Day 1 opens next. Nothing is logged until you finish a session.</span>
      </div>
    </Page>
  )
}

function SessionTab({ arc, w, openPlan }: { arc: Arc; w: WorkoutState; openPlan: () => void }) {
  const { hasData, longDate, startOnboarding } = arc
  const { days, doneCount, linkedHabit, nextDay, notice, progress, rotationDone, selectedDay } = w
  const [swapsOpen, setSwapsOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [machinesOpen, setMachinesOpen] = useState(false)

  if (!days.length || !selectedDay) {
    return (
      <Section>
        <div className={`${CARD} p-8 text-center`}>
          <h2 className="text-[17px] font-bold tracking-tight text-white">This plan has no sessions</h2>
          <p className="mt-2 text-sm text-zinc-500">Add a day to it, or go back to the default rotation.</p>
          <button onClick={openPlan} className={buttonClass('primary', 'md', 'mt-5')}>Open the plan <ArrowRight size={14} /></button>
        </div>
      </Section>
    )
  }

  const day = selectedDay
  const dayNumber = days.findIndex(d => d.id === day.id) + 1
  const nextNumber = nextDay ? days.findIndex(d => d.id === nextDay.id) + 1 : 0
  const doneOn = progress.done[day.id]
  const checks = progress.checks[day.id] || {}
  const ticked = w.checkedCount(day)
  const total = day.exercises.length
  const KindIcon = KIND_ICONS[day.kind] ?? Dumbbell
  const noticeHere = notice && notice.dayId === day.id ? notice : null

  return (
    <>
      <Section className="mt-5">
        <div className={`${CARD} p-3 sm:p-5`}>
          <div className="flex items-center gap-3 px-1 sm:px-0">
            <Ring pct={Math.round((doneCount / days.length) * 100)} size={48} stroke={4}>
              <span className="text-[11px] font-mono font-bold tabular-nums text-white">{doneCount}/{days.length}</span>
            </Ring>
            <div className="min-w-0">
              <div className="text-[11px] font-mono tracking-widest text-zinc-400">Cycle {progress.cycle}</div>
              <div className="text-[16px] sm:text-[17px] font-bold text-white leading-tight">
                {rotationDone ? 'Rotation complete' : `Next up: Day ${nextNumber}`}
              </div>
            </div>
            <div className="ml-auto text-right text-[11px] font-mono text-zinc-500 tabular-nums">
              {progress.log.length} logged
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:p-1 sm:-m-1 sm:mt-3 sm:grid-cols-none sm:grid-flow-col sm:auto-cols-[minmax(120px,1fr)] sm:gap-2 sm:overflow-x-auto">
            {days.map((d, i) => {
              const done = !!progress.done[d.id]
              const isNext = nextDay?.id === d.id
              const picked = d.id === day.id
              return (
                <button
                  key={d.id}
                  onClick={() => w.pickDay(d.id)}
                  aria-pressed={picked}
                  aria-label={`Day ${i + 1}, ${dayTitle(d)}${done ? ', done' : isNext ? ', next' : ''}`}
                  className={cn(
                    'relative h-12 sm:h-auto sm:min-h-[72px] rounded-xl border sm:p-3 sm:text-left transition',
                    done ? 'bg-white border-white' : isNext ? 'bg-zinc-950 border-zinc-500' : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700',
                    picked && 'ring-2 ring-zinc-400 ring-offset-2 ring-offset-zinc-900',
                  )}
                >
                  <span className={cn('sm:hidden grid place-items-center text-[15px] font-mono font-bold tabular-nums', done ? 'text-zinc-900' : isNext ? 'text-white' : 'text-zinc-500')}>
                    {done ? <Check size={16} /> : i + 1}
                  </span>
                  <span className={cn('hidden sm:flex items-center justify-between text-[11px] font-mono', done ? 'text-zinc-500' : 'text-zinc-400')}>
                    Day {i + 1}
                    {done ? <Check size={13} className="text-zinc-900" /> : isNext ? <span className="text-white">Next</span> : null}
                  </span>
                  <span className="hidden sm:block mt-1"><span className={cn('text-[12px] leading-4 font-medium line-clamp-2', done ? 'text-zinc-900' : 'text-zinc-200')}>{dayTitle(d)}</span></span>
                </button>
              )
            })}
          </div>

          {rotationDone ? (
            <div className={`${INSET} mt-3 p-3 flex flex-wrap items-center justify-between gap-3`}>
              <span className="text-[13px] text-zinc-300">Every session in cycle {progress.cycle} is done.</span>
              <button onClick={w.startNextRotation} className={buttonClass('primary', 'sm', 'w-full sm:w-auto')}>Start cycle {progress.cycle + 1} <ArrowRight size={14} /></button>
            </div>
          ) : doneCount > 0 ? (
            <button
              onClick={() => { if (confirm(`Start cycle ${progress.cycle + 1} now? The sessions you have not done in this cycle are skipped.`)) w.startNextRotation() }}
              className="mt-1 h-11 px-1 text-[12px] text-zinc-500 underline decoration-zinc-700 hover:text-white transition"
            >
              Start the next cycle early
            </button>
          ) : null}
        </div>
      </Section>

      <div className="mt-3 sm:mt-4 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-3 sm:gap-4 items-start">
        <section className={CARD} aria-labelledby="session-title">
          <div className="p-4 sm:p-6 pb-0 sm:pb-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Eyebrow icon={KindIcon}>Day {dayNumber} · {kindLabel(day)}</Eyebrow>
                <h2 id="session-title" className="mt-2 text-[20px] sm:text-[22px] font-bold tracking-tight text-white text-balance">{dayTitle(day)}</h2>
                {day.goal ? <p className="mt-1.5 text-sm leading-6 text-zinc-400">{day.goal}</p> : null}
              </div>
            </div>
            <div className="mt-4 h-1 rounded-full bg-zinc-800 overflow-hidden" role="progressbar" aria-label="Exercises ticked" aria-valuemin={0} aria-valuemax={total} aria-valuenow={ticked}>
              <div className="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${total ? (ticked / total) * 100 : 0}%` }} />
            </div>

            <div className="mt-4 space-y-2">
              {day.exercises.map((e, i) => {
                const on = !!checks[e.id]
                return (
                  <label
                    key={e.id}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border px-3 py-3 transition select-none active:scale-[0.99]',
                      doneOn ? 'cursor-default' : 'cursor-pointer',
                      on ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800',
                      !on && !doneOn && 'hover:border-zinc-700',
                      doneOn && !on && 'opacity-50',
                    )}
                  >
                    <input type="checkbox" checked={on} disabled={!!doneOn} onChange={() => w.toggleExercise(day.id, e.id)} className="sr-only" />
                    <span className={cn('w-7 h-7 shrink-0 rounded-full grid place-items-center border text-[11px] font-mono', on ? 'bg-zinc-900 border-zinc-900 text-white' : 'border-zinc-700 text-zinc-500')}>
                      {on ? <Check size={14} /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={cn('text-[15px] font-medium leading-5', on ? 'text-zinc-900' : 'text-zinc-100')}>{exerciseName(e)}</span>
                          {e.tag ? <span className={cn(TAG, on ? 'border-zinc-300 text-zinc-600' : 'border-zinc-700 text-zinc-400')}>{e.tag}</span> : null}
                        </span>
                        {e.dose ? <span className={cn('shrink-0 text-right text-[13px] font-mono font-semibold tabular-nums', on ? 'text-zinc-900' : 'text-white')}>{e.dose}</span> : null}
                      </span>
                      {e.targets ? <span className={cn('mt-1 block text-[12px] leading-5', on ? 'text-zinc-600' : 'text-zinc-500')}>{e.targets}</span> : null}
                      {e.note ? <span className={cn('block text-[12px] leading-5', !e.targets && 'mt-1', on ? 'text-zinc-600' : 'text-zinc-400')}>{e.note}</span> : null}
                      {e.steps?.length ? (
                        <span className={cn('mt-1.5 block space-y-0.5 text-[12px] leading-5', on ? 'text-zinc-700' : 'text-zinc-300')}>
                          {e.steps.map(s => <span key={s} className="block">{s}</span>)}
                        </span>
                      ) : null}
                    </span>
                  </label>
                )
              })}
              {total === 0 ? <p className="text-sm text-zinc-500">No exercises in this session yet. Add some in the plan.</p> : null}
            </div>

            {day.swaps ? (
              <Disclosure open={swapsOpen} onToggle={() => setSwapsOpen(v => !v)} title="If the equipment is taken" className="mt-3">
                <p className="text-[13px] leading-6 text-zinc-400">{day.swaps}</p>
              </Disclosure>
            ) : null}

            {noticeHere ? (
              <div role="status" aria-live="polite" className={`${INSET} mt-3 p-3 flex flex-wrap items-center justify-between gap-3`}>
                <span className="text-[13px] leading-5 text-zinc-200">
                  Day {dayNumber} done.{noticeHere.habit ? ` ${noticeHere.habit} is ticked for today.` : ''}
                </span>
                {nextDay ? <button onClick={() => w.pickDay(nextDay.id)} className={buttonClass('ghost', 'sm', 'w-full sm:w-auto')}>See Day {nextNumber} <ArrowRight size={14} /></button> : null}
              </div>
            ) : null}
          </div>

          <div className="sticky bottom-[var(--tabbar)] z-10 mt-4 rounded-b-2xl border-t border-zinc-800 bg-zinc-900/95 backdrop-blur px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
            {doneOn ? (
              <>
                <span className="inline-flex items-center gap-2 text-[13px] text-zinc-300"><Check size={14} /> Done {longDate(doneOn)}</span>
                <button key="reopen" onClick={() => w.reopenSession(day.id)} className={buttonClass('ghost', 'sm', 'ml-auto')}><RotateCcw size={13} /> Reopen</button>
              </>
            ) : (
              <>
                <span className="shrink-0 text-[13px] font-mono tabular-nums text-zinc-400"><span className="text-white font-bold">{ticked}</span>/{total}</span>
                <button key="finish" disabled={ticked === 0} onClick={() => w.finishSession(day.id)} className={buttonClass('primary', 'lg', 'flex-1 sm:flex-none sm:ml-auto')}>
                  {ticked > 0 && ticked < total ? 'Finish anyway' : 'Finish session'} <Check size={15} />
                </button>
              </>
            )}
          </div>
        </section>

        <aside className="space-y-3 sm:space-y-4">
          <div className={`${CARD} p-4 sm:p-5`}>
            <Eyebrow icon={Link2}>Your habits</Eyebrow>
            {linkedHabit ? (
              <p className="mt-2 text-[13px] leading-6 text-zinc-400">
                Finishing a session ticks <span className="text-zinc-200">{linkedHabit.name}</span> for today, so it counts toward your streak and perfect days. Reopening a session leaves that check in place.
              </p>
            ) : hasData ? (
              <>
                <p className="mt-2 text-[13px] leading-6 text-zinc-400">
                  Sessions are logged here only. Add the Gym / Train habit to a plan that covers today and a finished session will tick it.
                </p>
                <button onClick={() => startOnboarding()} className={buttonClass('ghost', 'sm', 'mt-3')}><Pencil size={13} /> Edit plan</button>
              </>
            ) : (
              <>
                <p className="mt-2 text-[13px] leading-6 text-zinc-400">
                  The rotation works on its own. Set up a plan with the Gym / Train habit and every finished session will tick it.
                </p>
                <button onClick={() => startOnboarding()} className={buttonClass('ghost', 'sm', 'mt-3')}>Set up your plan <ArrowRight size={14} /></button>
              </>
            )}
          </div>

          <div className={`${CARD} px-4 sm:px-5 py-2 divide-y divide-zinc-800`}>
            <Disclosure open={rulesOpen} onToggle={() => setRulesOpen(v => !v)} title="Rules for every session" className="py-2">
              <ol className="space-y-3 pb-2">
                {WORKOUT_RULES.map((r, i) => (
                  <li key={r.title} className="flex gap-3 text-[13px] leading-6">
                    <span className="w-5 shrink-0 font-mono text-zinc-600 tabular-nums">{i + 1}</span>
                    <span className="text-zinc-400"><span className="text-zinc-200">{r.title}.</span> {r.text}</span>
                  </li>
                ))}
              </ol>
              <p className="pb-2 text-[12px] leading-5 text-zinc-500">A starting template, not medical advice. Stop if something hurts, and adjust the volume to how you recover.</p>
            </Disclosure>
            <Disclosure open={machinesOpen} onToggle={() => setMachinesOpen(v => !v)} title="Using the cardio machines" className="py-2">
              <ul className="space-y-3 pb-2">
                {MACHINE_NOTES.map(m => (
                  <li key={m.title} className="text-[13px] leading-6 text-zinc-400"><span className="text-zinc-200">{m.title}.</span> {m.text}</li>
                ))}
              </ul>
              <p className="pb-2 text-[12px] leading-5 text-zinc-500">If your legs are tired, cut the cardio before you cut the lifting.</p>
            </Disclosure>
          </div>
        </aside>
      </div>
    </>
  )
}

function WeekDots({ dates, done, today }: { dates: string[]; done: string[]; today: string }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {dates.map((d, i) => {
        const on = done.includes(d)
        return (
          <span
            key={d}
            className={cn(
              'w-6 h-6 rounded-full grid place-items-center border text-[10px] font-mono',
              on ? 'bg-white border-white text-zinc-900' : d === today ? 'border-zinc-500 text-zinc-300' : 'border-zinc-800 text-zinc-600',
            )}
          >
            {on ? <Check size={12} /> : WEEKDAY_LETTERS[i]}
          </span>
        )
      })}
    </span>
  )
}

function BodyweightTab({ arc, w }: { arc: Arc; w: WorkoutState }) {
  const { longDate } = arc
  const { today, weekDates } = w
  const all = BODYWEIGHT_GROUPS.flatMap(g => g.targets)
  const onTarget = all.filter(t => w.bodyweightDays(t.id).length >= t.min).length
  const mobilityDays = w.bodyweightDays(DAILY_MOBILITY.id)
  const mobilityToday = mobilityDays.includes(today)

  return (
    <>
      <Section className="mt-5">
        <div className={`${CARD} p-4 sm:p-5 flex items-center gap-3.5`}>
          <Ring pct={Math.round((onTarget / all.length) * 100)} size={48} stroke={4}>
            <span className="text-[11px] font-mono font-bold tabular-nums text-white">{onTarget}/{all.length}</span>
          </Ring>
          <div className="min-w-0">
            <div className="text-[11px] font-mono tracking-widest text-zinc-400">Week of {longDate(weekDates[0])}</div>
            <div className="text-[16px] sm:text-[17px] font-bold text-white leading-tight">{onTarget} of {all.length} on target</div>
            <p className="mt-1 text-[12px] leading-5 text-zinc-500">Weekly targets, not daily quotas. The gym sessions already load these muscles, so spread them out.</p>
          </div>
        </div>
      </Section>

      <div className="mt-3 sm:mt-4 grid lg:grid-cols-2 gap-3 sm:gap-4 items-start">
        <div className={`${CARD} p-4 sm:p-5 lg:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <Eyebrow>Every day</Eyebrow>
              <div className="mt-1.5 flex items-baseline gap-3">
                <h2 className="text-[15px] font-semibold text-white">{DAILY_MOBILITY.name}</h2>
                <span className="text-[13px] font-mono font-semibold text-white">{DAILY_MOBILITY.amount}</span>
              </div>
            </div>
            <WeekDots dates={weekDates} done={mobilityDays} today={today} />
          </div>
          <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-0.5 text-[13px] leading-6 text-zinc-300">
            {DAILY_MOBILITY.steps.map(s => <li key={s}>{s}</li>)}
          </ul>
          <button
            onClick={() => w.toggleBodyweight(DAILY_MOBILITY.id)}
            aria-pressed={mobilityToday}
            className={buttonClass(mobilityToday ? 'secondary' : 'primary', 'md', 'mt-4 w-full sm:w-auto')}
          >
            {mobilityToday ? <><Check size={15} /> Done today</> : 'Log today'}
          </button>
        </div>

        {BODYWEIGHT_GROUPS.map(g => (
          <div key={g.title} className={cn(CARD, 'p-4 sm:p-5', g.title === 'Extras' && 'lg:col-span-2')}>
            <Eyebrow>{g.title}</Eyebrow>
            <div className={cn('mt-3 grid gap-2', g.title === 'Extras' && 'lg:grid-cols-2')}>
              {g.targets.map(t => {
                const days = w.bodyweightDays(t.id)
                const loggedToday = days.includes(today)
                const reached = days.length >= t.min
                return (
                  <div key={t.id} className={cn('rounded-xl border p-3 transition', loggedToday ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800')}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className={cn('text-[15px] font-medium', loggedToday ? 'text-zinc-900' : 'text-zinc-100')}>{t.name}</h3>
                      <span className={cn('shrink-0 text-[15px] font-mono font-bold tabular-nums', loggedToday ? 'text-zinc-900' : 'text-white')}>{t.amount}</span>
                    </div>
                    <p className={cn('mt-0.5 text-[12px] leading-5', loggedToday ? 'text-zinc-600' : 'text-zinc-500')}>
                      {[t.how, perWeek(t), t.skip].filter(Boolean).join(' · ')}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <span className="flex gap-1.5" aria-hidden>
                        {Array.from({ length: t.max }, (_, i) => (
                          <span
                            key={i}
                            className={cn(
                              'w-3 h-3 rounded-full border',
                              i < days.length
                                ? loggedToday ? 'bg-zinc-900 border-zinc-900' : 'bg-white border-white'
                                : loggedToday ? 'border-zinc-400' : i < t.min ? 'border-zinc-500' : 'border-zinc-700 border-dashed',
                            )}
                          />
                        ))}
                      </span>
                      <span className={cn('text-[12px] font-mono tabular-nums', loggedToday ? 'text-zinc-700' : reached ? 'text-white' : 'text-zinc-500')}>
                        {reached ? 'On target' : `${days.length} of ${t.min} this week`}
                      </span>
                      <button
                        onClick={() => w.toggleBodyweight(t.id)}
                        aria-pressed={loggedToday}
                        aria-label={loggedToday ? `${t.name}, logged today. Undo` : `Log ${t.name} for today`}
                        className={cn(
                          'ml-auto h-11 px-4 shrink-0 inline-flex items-center gap-1.5 rounded-full border text-[13px] font-semibold transition',
                          loggedToday ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-100 hover:border-zinc-500',
                        )}
                      >
                        {loggedToday ? <><Check size={14} /> Today</> : 'Log today'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px] leading-5 text-zinc-500 max-w-[620px]">
        Starting targets, not tests. Build up to the numbers with clean form, and stop if a joint hurts. The week runs Monday to Sunday.
      </p>
    </>
  )
}

function PlanTab({ w }: { w: WorkoutState }) {
  const { base, days, doneCount, editing, isCustom, plan, progress } = w
  const hasProgress = progress.log.length > 0 || doneCount > 0 || Object.keys(progress.checks).length > 0

  function choose(id: string) {
    if (id === base.id) return
    if (doneCount > 0 && !confirm('Switch plans? The new plan starts at Day 1 of cycle 1. Sessions you have logged stay in the count.')) return
    w.selectPlan(id)
  }

  return (
    <>
      <Section className="mt-5">
        {isCustom ? (
          <div className={`${CARD} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3`}>
            <div className="min-w-0 flex-1 basis-[240px]">
              {editing ? (
                <Input aria-label="Plan name" value={plan.name} onChange={e => w.renamePlan(e.target.value)} placeholder="Plan name" maxLength={40} className="h-11 sm:max-w-[320px]" />
              ) : (
                <>
                  <div className="text-[15px] font-semibold text-white">Your plan</div>
                  <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">Saved in this browser. Your progress carries over when you edit it.</p>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              {editing ? (
                <button onClick={() => w.setEditing(false)} className={buttonClass('primary', 'sm', 'flex-1 sm:flex-none')}>Done <Check size={14} /></button>
              ) : (
                <>
                  <button
                    onClick={() => { if (confirm(`Delete your plan and go back to ${base.plan.name}? Sessions you have logged stay.`)) w.resetPlan() }}
                    className={buttonClass('danger', 'sm', 'flex-1 sm:flex-none')}
                  >
                    <Trash2 size={13} /> Delete my plan
                  </button>
                  <button onClick={w.customize} className={buttonClass('secondary', 'sm', 'flex-1 sm:flex-none')}><Pencil size={13} /> Edit plan</button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className={`${CARD} p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-white">Choose a plan</div>
                <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">Follow the days in order. After a missed day, pick up at the next number.</p>
              </div>
              <button onClick={w.customize} className={buttonClass('secondary', 'sm', 'w-full sm:w-auto')}><Pencil size={13} /> Customize this plan</button>
            </div>
            <div role="radiogroup" aria-label="Workout plan" className="mt-4 grid md:grid-cols-3 gap-2">
              {BUILT_IN_PLANS.map(b => {
                const on = b.id === base.id
                return (
                  <button
                    key={b.id}
                    role="radio"
                    aria-checked={on}
                    onClick={() => choose(b.id)}
                    className={cn('rounded-xl border p-3 text-left transition', on ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700')}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn('text-[14px] font-semibold', on ? 'text-zinc-900' : 'text-zinc-100')}>{b.plan.name}</span>
                      <span className={cn('w-5 h-5 shrink-0 rounded-full grid place-items-center border', on ? 'bg-zinc-900 border-zinc-900 text-white' : 'border-zinc-700 text-transparent')}><Check size={12} /></span>
                    </span>
                    <span className={cn('mt-1 block text-[12px] leading-5', on ? 'text-zinc-600' : 'text-zinc-500')}>{b.summary}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </Section>

      <div className="mt-3 sm:mt-4 grid md:grid-cols-2 gap-3 sm:gap-4">
        {days.map((d, i) => (editing && isCustom
          ? <DayEditor key={d.id} w={w} day={d} index={i} />
          : <DayCard key={d.id} day={d} index={i} />))}
      </div>

      {editing && isCustom ? (
        <button onClick={w.addDay} className={buttonClass('ghost', 'md', 'mt-4 w-full sm:w-auto')}><Plus size={14} /> Add a day</button>
      ) : null}

      {!editing ? (
        <div className={`${CARD} mt-3 sm:mt-4 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3`}>
          <div className="min-w-0 flex-1 basis-[240px]">
            <div className="text-[15px] font-semibold text-white">Reset workout progress</div>
            <p className="mt-0.5 text-[13px] leading-5 text-zinc-500">Clears the current cycle, every logged session and the bodyweight log. Your plan and your habit checks stay.</p>
          </div>
          <button
            disabled={!hasProgress && !w.hasBodyweight}
            onClick={() => { if (confirm('Reset workout progress? The cycle, the logged sessions and the bodyweight log are cleared in this browser. This cannot be undone.')) w.resetProgress() }}
            className={buttonClass('danger', 'sm', 'w-full sm:w-auto')}
          >
            <RotateCcw size={13} /> Reset progress
          </button>
        </div>
      ) : null}
    </>
  )
}

function DayCard({ day, index }: { day: WorkoutDay; index: number }) {
  const KindIcon = KIND_ICONS[day.kind] ?? Dumbbell
  return (
    <div className={`${CARD} p-4 sm:p-5`}>
      <Eyebrow icon={KindIcon}>Day {index + 1} · {kindLabel(day)}</Eyebrow>
      <h2 className="mt-2 text-[15px] font-semibold text-white">{dayTitle(day)}</h2>
      {day.goal ? <p className="mt-1 text-[13px] leading-5 text-zinc-500">{day.goal}</p> : null}
      <ul className="mt-3 divide-y divide-zinc-800/70">
        {day.exercises.map(e => (
          <li key={e.id} className="py-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-zinc-200">
                {exerciseName(e)}
                {e.tag ? <span className={cn(TAG, 'border-zinc-700 text-zinc-400')}>{e.tag}</span> : null}
              </span>
              <span className="shrink-0 text-[12px] font-mono text-zinc-300 tabular-nums">{e.dose}</span>
            </div>
            {e.steps?.length ? <p className="mt-0.5 text-[12px] leading-5 text-zinc-500">{e.steps.join(' · ')}</p> : null}
          </li>
        ))}
      </ul>
      {day.swaps ? <p className="mt-3 text-[12px] leading-5 text-zinc-500"><span className="text-zinc-400">If the equipment is taken:</span> {day.swaps}</p> : null}
    </div>
  )
}

function DayEditor({ w, day, index }: { w: WorkoutState; day: WorkoutDay; index: number }) {
  const last = w.days.length - 1
  const n = index + 1
  return (
    <div className={`${CARD} p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono tracking-widest text-zinc-500">Day {n}</span>
        <div className="flex -mr-2">
          <button onClick={() => w.moveDay(day.id, -1)} disabled={index === 0} aria-label={`Move day ${n} earlier`} className={ICON_BUTTON}><ArrowUp size={15} /></button>
          <button onClick={() => w.moveDay(day.id, 1)} disabled={index === last} aria-label={`Move day ${n} later`} className={ICON_BUTTON}><ArrowDown size={15} /></button>
          <button
            onClick={() => { if (confirm(`Remove day ${n}${day.title.trim() ? `, ${day.title.trim()}` : ''}?`)) w.removeDay(day.id) }}
            aria-label={`Remove day ${n}`}
            className={cn(ICON_BUTTON, 'hover:text-red-300')}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      <div className="mt-1 space-y-2">
        <Input aria-label={`Day ${n} name`} value={day.title} onChange={e => w.updateDay(day.id, { title: e.target.value })} placeholder="Session name" maxLength={60} className="h-11 font-medium" />
        <Input aria-label={`Day ${n} goal`} value={day.goal} onChange={e => w.updateDay(day.id, { goal: e.target.value })} placeholder="What this session is for" maxLength={140} className="h-11" />
      </div>
      <div className="mt-4 space-y-2">
        {day.exercises.map((e, i) => (
          <div key={e.id} className={`${INSET} p-2 flex flex-wrap items-center gap-x-2 gap-y-1`}>
            <Input aria-label={`Exercise ${i + 1} name`} value={e.name} onChange={ev => w.updateExercise(day.id, e.id, { name: ev.target.value })} placeholder="Exercise" maxLength={60} className="h-11 flex-1 basis-full sm:basis-[180px]" />
            <Input aria-label={`Exercise ${i + 1} sets and reps`} value={e.dose} onChange={ev => w.updateExercise(day.id, e.id, { dose: ev.target.value })} placeholder="3 × 8–10" maxLength={24} className="h-11 flex-1 min-w-0 sm:flex-none sm:w-[124px] font-mono" />
            <div className="flex shrink-0">
              <button onClick={() => w.moveExercise(day.id, e.id, -1)} disabled={i === 0} aria-label={`Move exercise ${i + 1} up`} className={ICON_BUTTON}><ArrowUp size={14} /></button>
              <button onClick={() => w.moveExercise(day.id, e.id, 1)} disabled={i === day.exercises.length - 1} aria-label={`Move exercise ${i + 1} down`} className={ICON_BUTTON}><ArrowDown size={14} /></button>
              <button onClick={() => w.removeExercise(day.id, e.id)} aria-label={`Remove exercise ${i + 1}`} className={cn(ICON_BUTTON, 'hover:text-red-300')}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => w.addExercise(day.id)} className={buttonClass('ghost', 'sm', 'mt-3')}><Plus size={14} /> Add exercise</button>
    </div>
  )
}
