import { useMemo, useState } from 'react'
import { ArrowRight, CalendarRange, Check, Lock, Snowflake, Trophy, X } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { useDialog } from '@/hooks/useDialog'
import type { ArcMode, ArcRange, Habit, HabitId, NextArc, Plan, Reminders, Tier } from '@/lib/types'
import { ALL_WEEKDAYS, WEEKDAYS, daysBetween, partialChoices, winterChoice, yearChoices, yearNum, type PlanChoice } from '@/lib/date'
import { customHabitId } from '@/lib/habits'
import { HabitIcon } from '@/components/app/HabitIcon'
import { HabitTile } from '@/components/app/HabitTile'
import { Input } from '@/components/ui/input'
import { Logo } from '@/components/app/Ring'
import { DEFAULT_REMINDERS, REMINDER_SLOTS, SLOT_LABELS, clockLabel, normalizeReminders } from '@/lib/reminders'
import { PRESETS, TIER_LABELS } from '@/lib/presets'
import { templates } from '@/config'
import { buttonClass } from '@/components/app/Surface'
import { Switch } from '@/components/ui/switch'
import { Disclosure } from '@/components/app/Disclosure'
import { cn, openNativePicker } from '@/lib/utils'
import { track } from '@/clarity'

const CHIP = 'h-11 px-4 rounded-full text-[13px] font-medium border transition inline-flex items-center gap-1.5'
const chip = (on: boolean) => cn(CHIP, on ? 'bg-white text-zinc-900 border-white' : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white')
const LABEL = 'block text-sm font-medium text-zinc-500'

const PLANS: { id: Plan; title: string; body: string; icon: typeof Trophy }[] = [
  { id: 'year', title: 'Entire year', body: 'January to December. Winter arc included.', icon: Trophy },
  { id: 'partial', title: 'Partial', body: '30, 60 or 90 days, or your own dates.', icon: CalendarRange },
  { id: 'winter', title: 'Winter arc', body: 'October 1 to December 31.', icon: Snowflake },
]

export function OnboardingDialog({ arc }: { arc: Arc }) {
  const { arcEnded, effectiveHabits, hasData, longDate, recommended, saveSetup, season, settings, setSetup, setup, today, winterOpens } = arc
  const close = () => setSetup(null)
  const dialog = useDialog(close, 'Set up your plan')

  const lengths = useMemo(() => partialChoices(today), [today])
  const winter = useMemo(() => winterChoice(today), [today])

  // A finished run is not offered back with its old dates: setup opens on what comes next.
  const editing = hasData && !!settings && !arcEnded
  const template = templates.find(t => t.id === setup?.template)
  // Editing a year that is already under way keeps the day it started, or the days before today would drop out of it.
  const years = useMemo(() => yearChoices(today).map(c => (
    editing && settings.plan === 'year' && settings.end === c.range.end && settings.start < c.range.start ? { ...c, range: { start: settings.start, end: settings.end } } : c
  )), [today, editing, settings])
  const [step, setStep] = useState(template ? 2 : 1)
  const [name, setName] = useState(settings?.name ?? '')
  const [plan, setPlan] = useState<Plan>(editing ? arc.plan : 'year')
  const [range, setRange] = useState<ArcRange>(editing ? { start: settings.start, end: settings.end } : recommended.range)
  const [mode, setMode] = useState<ArcMode>(editing && settings.mode === 'warmup' ? 'warmup' : 'arc')
  const [next, setNext] = useState<NextArc | undefined>(editing ? settings.next : undefined)
  const [days, setDays] = useState<number[]>(Array.isArray(settings?.activeDays) && settings.activeDays.length ? settings.activeDays : ALL_WEEKDAYS)
  const [reminders, setReminders] = useState<Reminders>(settings ? normalizeReminders(settings.reminders) : DEFAULT_REMINDERS)
  const [remindersShown, setRemindersShown] = useState(false)
  // Somebody new gets the smallest template ticked, so Save works straight away and they edit from there.
  const starter = template ?? (effectiveHabits.length === 0 ? templates.find(t => t.id === 'minimal') : undefined)
  const [selected, setSelected] = useState<Set<HabitId>>(() => new Set(starter ? starter.habitIds : effectiveHabits.map(h => h.id)))
  const [customList, setCustomList] = useState<Habit[]>(() => (template ? [] : effectiveHabits.filter(h => h.tier === 'custom')))
  const [customName, setCustomName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function pick(c: PlanChoice) {
    setPlan(c.plan); setRange(c.range); setMode(c.mode); setNext(c.next); setError(null)
  }
  function choosePlan(p: Plan) {
    if (p === plan) return
    if (p === 'year') pick(years[0])
    else if (p === 'partial') pick(lengths[2])
    else if (winter) pick(winter)
  }
  /** Typing a date is always a plain run with dates of your own. */
  function setDate(part: Partial<ArcRange>) {
    setPlan('partial'); setRange(r => ({ ...r, ...part })); setMode('arc'); setNext(undefined); setError(null)
  }

  const length = range.start && range.end ? daysBetween(range.start, range.end) : 0
  const startsIn = range.start > today ? daysBetween(today, range.start) - 1 : 0
  const reminderSummary = REMINDER_SLOTS.filter(s => reminders[s]).map(s => clockLabel(reminders[s])).join(' · ') || 'Off'
  const presetsShown = PRESETS.filter(p => p.tier !== 'aesthetic' || season !== 'closed' || plan === 'winter' || selected.has(p.id))
  const chosen = [...PRESETS.filter(p => selected.has(p.id)), ...customList.filter(h => selected.has(h.id))]

  function toggle(id: HabitId) {
    setError(null)
    setSelected(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }
  function addCustom() {
    const label = customName.trim()
    if (!label) return
    const id = customHabitId(label, [...PRESETS.map(p => p.id), ...customList.map(h => h.id)])
    setCustomList(prev => [...prev, { id, name: label, icon: 'flag', tier: 'custom', desc: '' }])
    setSelected(prev => new Set([...prev, id]))
    setCustomName('')
  }
  function save() {
    setError(saveSetup({ name, range, plan, mode, next, days, reminders, habits: chosen }))
  }

  const planNote = plan === 'year'
    ? `Every day from ${range.start <= today ? (range.start === today ? 'today' : longDate(range.start)) : longDate(range.start)} to ${longDate(range.end)}. From October 1 the same grid also counts as your winter arc.`
    : plan === 'winter'
      ? mode === 'warmup'
        ? `A warm-up from today, so you are not waiting. The winter arc starts ${longDate(next?.start ?? range.end)} and the tracker rolls you into it with the same habits.`
        : `The winter arc is running and ends ${longDate(range.end)}. You start from today.`
      : 'Any dates you like. Use the fields below to set your own.'

  return (
    <div {...dialog} className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-zinc-950/80 backdrop-blur-xl">
      <div className="w-full max-w-[760px] max-h-full flex flex-col overscroll-contain rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl">
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2 min-w-0"><Logo size={24} /><span className="font-semibold text-[14px] text-white truncate">{editing ? 'Edit your plan' : 'Set up your plan'}</span> <span className="shrink-0 text-xs font-mono text-zinc-500">Step {step}/2</span></div>
          <button onClick={close} aria-label="Close" className="w-11 h-11 shrink-0 grid place-items-center rounded-full bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white transition"><X size={14} /></button>
        </div>

        {step === 1 && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
            <h2 className="text-[22px] font-bold tracking-tight text-white">How long are you in for?</h2>
            <p className="mt-1 text-sm text-zinc-500">Saved in this browser. No account, and you can change it later.</p>
            <div className="mt-5 space-y-5">
              <div className="grid sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Plan">
                {PLANS.map(p => {
                  const locked = p.id === 'winter' && !winter
                  const on = plan === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={locked}
                      onClick={() => choosePlan(p.id)}
                      className={cn('rounded-xl border p-3 text-left transition flex sm:flex-col gap-3 sm:gap-2', on ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700', locked && 'opacity-60 cursor-not-allowed hover:border-zinc-800')}
                    >
                      <span className={cn('w-8 h-8 shrink-0 rounded-full grid place-items-center border', on ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-zinc-800 border-zinc-700 text-zinc-300')}>
                        {locked ? <Lock size={14} /> : <p.icon size={14} />}
                      </span>
                      <span className="min-w-0">
                        <span className={cn('block text-sm font-semibold', on ? 'text-zinc-900' : 'text-white')}>{p.title}</span>
                        <span className={cn('block text-xs leading-5', on ? 'text-zinc-600' : 'text-zinc-500')}>{locked ? `Opens ${longDate(winterOpens)}. It is part of every year plan.` : p.body}</span>
                      </span>
                    </button>
                  )
                })}
              </div>

              {plan === 'year' && (
                <div className="flex flex-wrap gap-2">
                  {years.map(c => {
                    const on = range.start === c.range.start && range.end === c.range.end
                    const left = daysBetween(today, c.range.end)
                    const note = c.range.start.slice(5) === '01-01' ? 'Jan 1 to Dec 31' : c.range.start === today ? `${left} days left` : `since ${longDate(c.range.start)}`
                    return (
                      <button key={c.id} type="button" onClick={() => pick(c)} className={chip(on)}>
                        {on && <Check size={12} />}
                        {c.label}
                        <span className="text-zinc-500">· {note}</span>
                      </button>
                    )
                  })}
                </div>
              )}
              {plan === 'partial' && (
                <div className="flex flex-wrap gap-2">
                  {lengths.map(c => {
                    const on = range.start === c.range.start && range.end === c.range.end
                    return <button key={c.id} type="button" onClick={() => pick(c)} className={chip(on)}>{on && <Check size={12} />}{c.label}</button>
                  })}
                </div>
              )}

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-zinc-300">{plan === 'year' ? yearNum(range.end) : plan === 'winter' ? (mode === 'warmup' ? 'Warm-up' : 'Winter arc') : 'Your dates'}</span>
                  <span className={`text-sm font-mono ${length > 0 ? 'text-white' : 'text-red-300'}`}>{length > 0 ? `${length} days` : 'End date is before the start'}</span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-zinc-500">
                  {planNote}{' '}
                  {length > 0 && startsIn > 0 ? `Starts in ${startsIn} ${startsIn === 1 ? 'day' : 'days'}, and you can warm up until then.` : ''}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5"><label htmlFor="arc-start" className={LABEL}>Start</label><Input id="arc-start" type="date" value={range.start} onClick={openNativePicker} onChange={e => setDate({ start: e.target.value })} className="h-11 appearance-none" /></div>
                <div className="space-y-1.5"><label htmlFor="arc-end" className={LABEL}>End</label><Input id="arc-end" type="date" value={range.end} onClick={openNativePicker} onChange={e => setDate({ end: e.target.value })} className="h-11 appearance-none" /></div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={LABEL}>Which days</span>
                  <button type="button" onClick={() => setDays(ALL_WEEKDAYS)} className="text-[11px] font-mono text-zinc-500 hover:text-white transition">Every day</button>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map(d => {
                    const on = days.includes(d.i)
                    return (
                      <button
                        key={d.i}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setDays(prev => (on ? prev.filter(x => x !== d.i) : [...prev, d.i]))}
                        className={`h-11 min-w-0 px-0 rounded-full text-[12px] font-medium border transition grid place-items-center ${on ? 'bg-white text-zinc-900 border-white' : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-white'}`}
                      >
                        {d.short}
                      </button>
                    )
                  })}
                </div>
                <div className="text-xs text-zinc-500">
                  {days.length === 7
                    ? 'Every day counts. Miss one and the streak resets.'
                    : days.length === 0
                      ? 'Pick at least one day.'
                      : `${days.length} days a week. The rest are rest days and never count as a miss.`}
                </div>
              </div>

              <Disclosure
                open={remindersShown}
                onToggle={() => setRemindersShown(v => !v)}
                title={<>Daily reminders <span className="ml-1 text-[11px] font-mono font-normal text-zinc-500 whitespace-nowrap">{reminderSummary}</span></>}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5"
              >
                <div className="pb-2 space-y-2">
                  <div className="grid sm:grid-cols-2 gap-2">
                    {REMINDER_SLOTS.map(slot => {
                      const on = reminders[slot] !== null
                      return (
                        <div key={slot} className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[13px] text-zinc-300">{SLOT_LABELS[slot]}</span>
                            <Switch checked={on} onCheckedChange={v => setReminders(prev => ({ ...prev, [slot]: v ? DEFAULT_REMINDERS[slot] : null }))} ariaLabel={`${SLOT_LABELS[slot]} reminder`} size="sm" />
                          </div>
                          {on && (
                            <Input
                              type="time"
                              aria-label={`${SLOT_LABELS[slot]} reminder time`}
                              value={reminders[slot] ?? DEFAULT_REMINDERS[slot] ?? ''}
                              onClick={openNativePicker}
                              onChange={e => setReminders(prev => ({ ...prev, [slot]: e.target.value || null }))}
                              className="mt-2 h-11 appearance-none"
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-xs leading-5 text-zinc-500">
                    Your browser asks permission when you save. They fire only while the app is open, because there is no server to wake a closed browser. Change or silence them any time on the Today page.
                  </p>
                </div>
              </Disclosure>

              <div className="space-y-2">
                <label htmlFor="arc-name" className={LABEL}>Your name</label>
                <Input id="arc-name" value={name} onChange={e => setName(e.target.value)} placeholder="Optional" className="h-11" autoComplete="off" maxLength={40} />
                <div className="text-xs text-zinc-500">Only used as a heading on your stats page.</div>
              </div>
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="shrink-0 border-t border-zinc-800 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex justify-end">
            <button disabled={length < 1 || days.length === 0} onClick={() => { setStep(2); track('setup_habits') }} className={buttonClass('primary', 'md', 'w-full sm:w-auto')}>Continue <ArrowRight size={14} /></button>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
            <h2 className="text-[22px] font-bold tracking-tight text-white">Pick your habits</h2>
            <p className="mt-1 text-sm text-zinc-500">Three to five is enough. Ten is the cap.</p>

            <div className="mt-4">
              <div className="text-[11px] font-mono tracking-widest text-zinc-500">Start from a template</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {templates.map(t => {
                  const ids = t.habitIds
                  const on = ids.length === selected.size && ids.every(id => selected.has(id))
                  return (
                    <button key={t.id} type="button" aria-pressed={on} onClick={() => { setSelected(new Set(ids)); setError(null) }} title={t.desc} className={chip(on)}>
                      {on ? <Check size={12} /> : <HabitIcon name={t.icon} size={13} />}
                      {t.name}
                    </button>
                  )
                })}
                <button type="button" onClick={() => { setSelected(new Set()); setCustomList([]) }} className={buttonClass('ghost', 'sm')}>Clear</button>
              </div>
              <p className="mt-2 text-xs text-zinc-500">Ticks its habits below. Edit them after.</p>
            </div>
            <div className="mt-2 text-[11px] font-mono tracking-widest text-zinc-500">Selected {chosen.length} {chosen.length > 10 && '· over 10, which is hard to hold'}</div>
            {(['non-neg', 'extra', 'aesthetic', 'custom'] as Tier[]).map(tier => {
              const items = tier === 'custom' ? customList : presetsShown.filter(p => p.tier === tier)
              if (items.length === 0) return null
              return (
                <div key={tier} className="mt-5">
                  <div className="text-[11px] font-mono tracking-widest text-zinc-500">{TIER_LABELS[tier]}</div>
                  <div className="mt-2 grid sm:grid-cols-2 gap-2">
                    {items.map(p => (
                      <HabitTile
                        key={p.id}
                        icon={<HabitIcon name={p.icon} size={14} />}
                        name={p.name}
                        desc={p.desc}
                        selected={selected.has(p.id)}
                        onToggle={() => toggle(p.id)}
                        onRemove={tier === 'custom' ? () => {
                          setCustomList(prev => prev.filter(x => x.id !== p.id))
                          setSelected(prev => { const n = new Set(prev); n.delete(p.id); return n })
                        } : undefined}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
            <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
              <div className="text-[11px] font-mono tracking-widest text-zinc-500">Add your own</div>
              <div className="mt-2 flex gap-2">
                <Input aria-label="Custom habit name" value={customName} onChange={e => setCustomName(e.target.value)} placeholder="e.g. Run 5km" onKeyDown={e => e.key === 'Enter' && addCustom()} className="h-11" maxLength={60} />
                <button className={buttonClass('secondary', 'md')} onClick={addCustom}>Add</button>
              </div>
              <p className="mt-2 text-xs text-zinc-500">Joins the Custom group above, ticked.</p>
            </div>
            {editing && today > range.start && (
              <p className="mt-4 text-xs leading-5 text-zinc-500">A habit you add now counts from today. The days you have already logged keep the result they had.</p>
            )}
          </div>
        )}
        {step === 2 && (
          <div className="shrink-0 border-t border-zinc-800 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {(error || chosen.length === 0) && <p role="alert" className={`mb-2 text-xs ${error ? 'text-red-300' : 'text-zinc-500'}`}>{error ?? 'Pick at least one habit to save.'}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button className={buttonClass('ghost', 'md')} onClick={() => setStep(1)}>Back</button>
              <button disabled={chosen.length === 0} className={buttonClass('primary', 'md')} onClick={save}>Save · {chosen.length} <ArrowRight size={14} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
