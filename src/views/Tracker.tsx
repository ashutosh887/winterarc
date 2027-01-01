import { useState } from 'react'
import { Bell, BellOff, Check, ChevronDown, ChevronLeft, ChevronRight, Flame, Info, Moon, Share2, Snowflake } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Disclosure } from '@/components/app/Disclosure'
import { DataCard } from '@/components/app/DataCard'
import { WorkoutNext } from '@/components/app/WorkoutNext'
import { HabitIcon } from '@/components/app/HabitIcon'
import { NavLink } from '@/components/app/NavLink'
import { IconChip, buttonClass } from '@/components/app/Surface'
import { Ring } from '@/components/app/Ring'
import { DEFAULT_REMINDERS, REMINDER_SLOTS, SLOT_LABELS, clockLabel } from '@/lib/reminders'
import { addDays, daysBetween, weekOf } from '@/lib/date'
import { openNativePicker } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { TONE_BAR, TONE_CELL, dayTone } from '@/lib/tone'

const CARD = 'rounded-2xl border border-zinc-800 bg-zinc-900'
const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** The week around the selected day. Tap a day to check it in, or step a week at a time. */
function WeekStrip({ arc }: { arc: Arc }) {
  const { end, mark, selectedDate, setSelectedDate, start, today } = arc
  const cap = today < end ? today : end
  const week = weekOf(selectedDate)
  const jump = (delta: number) => {
    const next = addDays(selectedDate, delta)
    setSelectedDate(next < start ? start : next > cap ? cap : next)
  }
  const arrow = 'w-9 h-11 shrink-0 grid place-items-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent transition'
  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Pick a day">
      <button onClick={() => jump(-7)} disabled={week[0] <= start} aria-label="Previous week" className={arrow}><ChevronLeft size={16} /></button>
      <div className="flex-1 min-w-0 grid grid-cols-7 gap-1">
        {week.map((d, i) => {
          const outside = d < start || d > end
          const locked = outside || d > today
          const tone = dayTone(mark(d), d, today)
          const on = d === selectedDate
          return (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              disabled={locked}
              aria-pressed={on}
              aria-label={`${d}${d === today ? ', today' : ''}`}
              data-tone={outside ? undefined : tone}
              className={`min-w-0 flex flex-col items-center gap-1 rounded-xl py-1.5 transition ${on ? 'bg-zinc-800' : 'hover:bg-zinc-800/60'} ${locked ? 'opacity-35 cursor-not-allowed hover:bg-transparent' : ''}`}
            >
              <span className={`text-[10px] font-mono ${d === today ? 'text-win' : 'text-zinc-500'}`}>{WEEK_LETTERS[i]}</span>
              <span className={`w-8 h-8 rounded-full border grid place-items-center text-[12px] font-mono tabular-nums ${outside ? 'border-transparent text-zinc-600' : TONE_CELL[tone]} ${on ? 'ring-2 ring-offset-2 ring-offset-zinc-800 ring-win' : ''}`}>{d.slice(8, 10)}</span>
            </button>
          )
        })}
      </div>
      <button onClick={() => jump(7)} disabled={week[6] >= cap} aria-label="Next week" className={arrow}><ChevronRight size={16} /></button>
    </div>
  )
}

function CheckIn({ arc }: { arc: Arc }) {
  const {
    arcStarted, dailyPct, dayComplete, dayDoneCount, dayLabel, daysToStart, end, entries, isActiveDay, longDate, missedReminders,
    restoreUndo, runName, selectedDate, selectedHabits, selectedIsFuture, setSelectedDate, start, startOnboarding, startToday,
    startWarmUp, today, toggleDay, toggleHabit, totalDays, undo, warmUp,
  } = arc
  const cap = today < end ? today : end
  const entry = entries[selectedDate] || {}
  const rest = arcStarted && !isActiveDay(selectedDate)
  return (
    <section aria-labelledby="checkin-title" className={`${CARD} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="checkin-title" className="text-[17px] font-bold tracking-tight text-white truncate">{arcStarted ? dayLabel(selectedDate) : runName}</h2>
          <div className="text-[11px] font-mono text-zinc-500 truncate">
            {!arcStarted
              ? `Starts ${longDate(start)}`
              : `${runName} · day ${daysBetween(start, selectedDate)} of ${totalDays}${!isActiveDay(selectedDate) ? ' · rest day' : ''}`}
          </div>
        </div>
        <Ring pct={rest && !dayDoneCount ? 0 : dailyPct} size={44} stroke={3}>
          <span className={`text-[11px] font-mono font-bold ${dayComplete ? 'text-win' : 'text-zinc-300'}`}>
            {dayComplete ? <Check size={14} /> : rest && !dayDoneCount ? <Moon size={14} className="text-zinc-500" /> : `${dailyPct}%`}
          </span>
        </Ring>
      </div>

      {!arcStarted ? (
        <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
          <div className="text-[34px] leading-none font-bold tabular-nums text-white">{daysToStart}</div>
          <div className="mt-1 text-[13px] text-zinc-400">{daysToStart === 1 ? 'day until you start' : 'days until you start'}</div>
          <p className="mt-3 text-xs leading-5 text-zinc-500">
            {warmUp
              ? 'Nothing to check yet. Warm up until it starts, so checking in is already a habit on day one.'
              : 'Nothing to check yet. Start today instead, or edit the dates.'}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {warmUp
              ? <button onClick={startWarmUp} className={buttonClass('primary', 'sm')}>Start a warm-up</button>
              : <button onClick={startToday} className={buttonClass('primary', 'sm')}>Start today</button>}
            <button onClick={() => startOnboarding()} className={buttonClass('ghost', 'sm')}>Edit dates</button>
          </div>
          {warmUp && (
            <p className="mt-3 text-[11px] font-mono text-zinc-500 tabular-nums">
              {warmUp.start === warmUp.end ? longDate(warmUp.start) : `${longDate(warmUp.start)} to ${longDate(warmUp.end)}`}, then {runName}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-3"><WeekStrip arc={arc} /></div>
          {selectedDate === today && missedReminders.length > 0 && (
            <div role="status" className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 flex items-start gap-2.5">
              <span className="mt-px shrink-0 text-zinc-400"><BellOff size={14} /></span>
              <p className="text-[13px] leading-5 text-zinc-400">
                {missedReminders.length > 1 ? 'Both reminder times passed today.' : `${SLOT_LABELS[missedReminders[0]]} reminder time passed.`}
              </p>
            </div>
          )}
          <div className="mt-3 space-y-2">
            {selectedHabits.map((h, hi) => {
              const done = !!entry[h.id]
              return (
                <label key={h.id} className={`flex items-center gap-3 rounded-xl border px-3 min-h-[52px] py-2 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white ${selectedIsFuture ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${done ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'}`}>
                  <input type="checkbox" checked={done} disabled={selectedIsFuture} onChange={() => toggleHabit(selectedDate, h.id)} className="sr-only" />
                  <span className={`w-8 h-8 shrink-0 rounded-full grid place-items-center border ${done ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`}><HabitIcon name={h.icon} size={15} /></span>
                  <span className={`text-[15px] flex-1 min-w-0 ${done ? 'text-zinc-900 font-medium' : 'text-zinc-200'}`}>{h.name}</span>
                  {hi < 9 && <kbd className={`hidden lg:grid w-5 h-5 shrink-0 place-items-center rounded border text-[10px] font-mono ${done ? 'border-zinc-300 text-zinc-500' : 'border-zinc-800 text-zinc-600'}`}>{hi + 1}</kbd>}
                  <span aria-hidden className={`w-6 h-6 shrink-0 rounded-full border grid place-items-center ${done ? 'bg-zinc-900 border-zinc-900 text-white' : 'border-zinc-700 text-transparent'}`}><Check size={14} /></span>
                </label>
              )
            })}
            {selectedHabits.length === 0 && <p className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-[13px] text-zinc-500">No habit was owed on this day.</p>}
          </div>
          {undo && undo.date === selectedDate && (
            <div role="status" aria-live="polite" className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 flex items-center gap-2">
              <span className="text-xs text-zinc-400">Day cleared.</span>
              <button onClick={restoreUndo} className={buttonClass('secondary', 'sm', 'ml-auto')}>Undo</button>
            </div>
          )}
          <div className="mt-3 flex items-center gap-2">
            <span className="min-w-0 flex-1 text-xs font-mono truncate">
              {dayComplete
                ? <span className="text-win inline-flex items-center gap-1"><Check size={12} /> Perfect day</span>
                : rest && !dayDoneCount
                  ? <span className="text-zinc-500">Rest day. Nothing is owed.</span>
                  : <span className="text-zinc-400">{dayDoneCount} of {selectedHabits.length} done</span>}
            </span>
            {selectedDate !== cap && <button onClick={() => setSelectedDate(cap)} className={buttonClass('ghost', 'sm')}>Today</button>}
            <button disabled={selectedIsFuture || selectedHabits.length === 0} onClick={() => toggleDay(selectedDate)} className={buttonClass(dayComplete || rest ? 'ghost' : 'primary', 'sm')}>
              {dayComplete ? 'Uncheck all' : 'Mark all done'}
            </button>
          </div>
          <div className="hidden lg:flex mt-3 items-center gap-2 text-[10px] font-mono text-zinc-600">
            <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-950">&larr;</kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-950">&rarr;</kbd>
            <span>day</span>
            <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-950">T</kbd>
            <span>today</span>
            <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-950">1</kbd>
            <span>toggle</span>
          </div>
        </>
      )}
    </section>
  )
}

function StatTiles({ arc }: { arc: Arc }) {
  const { dayPct, runLabel, stats, totalDays } = arc
  const [streakInfo, setStreakInfo] = useState(false)
  const tile = `${CARD} p-3 flex items-center gap-2.5 min-w-0`
  const label = 'text-[11px] font-mono text-zinc-400 truncate'
  const value = 'text-[17px] font-bold text-white leading-tight tabular-nums'
  const ringText = 'text-[11px] font-mono font-bold tabular-nums text-white'
  return (
    <div>
      <div data-stagger className="grid grid-cols-2 gap-2.5">
        <div data-rise className={tile}>
          <Ring pct={dayPct} size={44} stroke={3}><span className={ringText}>{dayPct}%</span></Ring>
          <div className="min-w-0">
            <div className={label}>{runLabel}</div>
            <div className={value}>{stats.dayNum}<span className="text-xs font-mono text-zinc-500">/{totalDays}</span></div>
            <div className={label}>{stats.remaining} left</div>
          </div>
        </div>
        <div data-rise className={tile}>
          <Ring pct={stats.perfectPct} size={44} stroke={3}><span className={ringText}>{stats.perfectPct}%</span></Ring>
          <div className="min-w-0">
            <div className={label}>Perfect days</div>
            <div className={value}>{stats.perfect}<span className="text-xs font-mono text-zinc-500">/{stats.soFar}</span></div>
            <div className={label}>so far</div>
          </div>
        </div>
        <div data-rise className={tile}>
          <Ring pct={stats.rate} size={44} stroke={3}><span className={ringText}>{stats.rate}%</span></Ring>
          <div className="min-w-0">
            <div className={label}>Hit rate</div>
            <div className={value}>{stats.totalChecked}</div>
            <div className={label}>checks done</div>
          </div>
        </div>
        <div data-rise className={tile}>
          <span className="w-11 h-11 shrink-0 rounded-full border border-zinc-700 bg-zinc-800 grid place-items-center text-win"><Flame size={18} /></span>
          <div className="min-w-0 flex-1">
            <div className={label}>Streak</div>
            <div className={value}>{stats.streak}<span className="text-xs font-mono font-normal text-zinc-500"> {stats.streak === 1 ? 'day' : 'days'}</span></div>
            <div className={label}>best {stats.bestStreak}</div>
          </div>
          <button type="button" onClick={() => setStreakInfo(v => !v)} aria-label="How streaks are counted" aria-expanded={streakInfo} className="w-9 h-9 -mr-1 shrink-0 grid place-items-center rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition"><Info size={14} /></button>
        </div>
      </div>
      {streakInfo && (
        <p className={`${CARD} mt-2.5 p-3 text-[13px] leading-6 text-zinc-400`}>
          A day counts when every habit is checked. Rest days are skipped, so they never break it. One partial scheduled day ends it. Backfilling repairs it, because the streak reads the grid.
        </p>
      )}
    </div>
  )
}

/** October to December read out of the same log, shown while the season is live inside a longer run. */
function WinterStrip({ arc }: { arc: Arc }) {
  const { end, goTo, hasData, longDate, plan, runName, season, today, winter, winterArc } = arc
  if (winter) {
    const day = today > winter.to ? winter.total : daysBetween(winter.from, today)
    return (
      <section aria-label="Winter arc" className={`${CARD} p-4`}>
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 shrink-0 rounded-full border border-zinc-700 bg-zinc-800 grid place-items-center text-win"><Snowflake size={16} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-white">Winter arc, day {day} of {winter.total}</div>
            <div className="text-[11px] font-mono text-zinc-500 truncate">{winter.stats.perfect} perfect · streak {winter.stats.streak} · {winter.stats.rate}% hit rate</div>
          </div>
          <NavLink to="about" go={goTo} className="shrink-0 inline-flex items-center min-h-11 text-[12px] text-zinc-400 underline decoration-zinc-700 hover:text-white transition">About</NavLink>
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full bg-win" style={{ width: `${(day / winter.total) * 100}%` }} /></div>
        <p className="mt-2 text-[12px] leading-5 text-zinc-500">Part of {runName}. Same habits, same grid, counted from {longDate(winter.from)}.</p>
      </section>
    )
  }
  if (hasData && season === 'warmup' && plan !== 'winter' && end >= winterArc.start) {
    return (
      <section aria-label="Winter arc" className={`${CARD} p-4 flex items-center gap-3`}>
        <IconChip icon={Snowflake} size={36} />
        <p className="min-w-0 flex-1 text-[13px] leading-5 text-zinc-400"><span className="text-white font-medium">Winter arc starts {longDate(winterArc.start)}.</span> It is already part of your plan, so there is nothing to set up.</p>
      </section>
    )
  }
  return null
}

function Grid({ arc }: { arc: Arc }) {
  const { activeDays, allDates, effectiveHabits, entries, focusMonth, habitStreak, mark, months, openMonths, selectedDate, setOpenMonths, setSelectedDate, setShareOpen, today, totalDays } = arc
  const allOpen = openMonths.length === months.length
  return (
    <section aria-labelledby="grid-title" className={`${CARD} p-2.5 sm:p-4`}>
      <div className="flex flex-wrap items-center gap-2 px-1.5 sm:px-0">
        <h2 id="grid-title" className="text-[15px] font-semibold text-white mr-auto">Your grid</h2>
        {months.length > 1 && (
          <button onClick={() => setOpenMonths(allOpen ? [focusMonth] : months.map(m => m.key))} className={buttonClass('ghost', 'sm')}>
            {allOpen ? 'Collapse' : `All ${totalDays} days`}
          </button>
        )}
        <button onClick={() => setShareOpen(true)} aria-haspopup="dialog" className={buttonClass('secondary', 'sm')}><Share2 size={14} /> Share</button>
      </div>

      <div className="mt-3 px-1.5 sm:px-0 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-500">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-white" /> all</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-zinc-300" /> some</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500/15 border border-red-500/20" /> missed</span>
        {activeDays.length < 7 && <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-zinc-950 border border-zinc-800" /> rest</span>}
      </div>
      <div className="mt-3 space-y-2">
        {months.map(m => {
          const open = openMonths.includes(m.key)
          return (
            <div key={m.key} className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
              <button
                onClick={() => setOpenMonths(prev => (prev.includes(m.key) ? prev.filter(k => k !== m.key) : [...prev, m.key]))}
                aria-expanded={open}
                className="w-full min-h-11 px-3 flex items-center gap-3 text-left hover:bg-zinc-900/60 transition"
              >
                <ChevronDown size={14} className={`shrink-0 text-zinc-500 transition-transform ${open ? '' : '-rotate-90'}`} />
                <span className="text-[13px] font-medium text-white">{m.label}</span>
                <span className="ml-auto flex items-center gap-2 shrink-0">
                  <span className="hidden sm:flex gap-0.5" aria-hidden>
                    {m.dates.map(d => <span key={d} className={`w-1 h-4 rounded-full ${TONE_BAR[dayTone(mark(d), d, today)]}`} />)}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">{m.perfect}/{m.scheduled}</span>
                </span>
              </button>
              {open && (
                <div className="px-1.5 sm:px-3 pb-3 grid grid-cols-7 gap-1 sm:gap-1.5">
                  {m.dates.map(d => {
                    const dm = mark(d)
                    const future = d > today
                    return (
                      <button
                        key={d}
                        onClick={() => setSelectedDate(d)}
                        disabled={future}
                        aria-label={future ? `${d}, not yet` : dm.rest ? `${d}, rest day` : `${d}, ${dm.done} of ${dm.due} done`}
                        data-tone={dayTone(dm, d, today)}
                        className={`relative min-h-11 sm:min-h-0 sm:aspect-square rounded-md border flex flex-col items-center justify-center transition ${future ? 'cursor-not-allowed opacity-60' : 'active:scale-95 hover:scale-[1.04]'} ${TONE_CELL[dayTone(dm, d, today)]} ${d === selectedDate ? 'ring-2 ring-offset-2 ring-offset-zinc-950 ring-win' : ''}`}
                      >
                        <span className="text-[11px] font-mono tabular-nums">{d.slice(8, 10)}</span>
                        <span className="hidden sm:block text-[9px] font-mono opacity-70">{dm.rest ? 'rest' : future ? '' : `${dm.done}/${dm.due}`}</span>
                        {d === today && <span className="absolute -top-1 -right-1 w-2 h-2 bg-win rounded-full border border-zinc-900" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-6 px-1.5 sm:px-0">
        <h3 className="text-[11px] font-mono tracking-widest text-zinc-500">Habit rings</h3>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(108px,1fr))] gap-3">
          {effectiveHabits.map(h => {
            const from = h.since && h.since > allDates[0] ? h.since : allDates[0]
            const owed = allDates.filter(d => d >= from && d <= today && !mark(d).rest)
            const hits = owed.filter(d => (entries[d] || {})[h.id]).length
            const pct = owed.length ? Math.round((hits / owed.length) * 100) : 0
            return (
              <div key={h.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 flex flex-col items-center gap-1.5">
                <Ring pct={pct} size={56} stroke={4}><span className="text-zinc-200"><HabitIcon name={h.icon} size={16} /></span></Ring>
                <div className="text-[11px] text-center leading-tight text-zinc-200 line-clamp-2 min-h-[26px] flex items-center" title={h.name}>{h.name}</div>
                <div className="text-[11px] font-mono text-zinc-300 tabular-nums">{habitStreak(h.id)}d streak</div>
                <div className="text-[11px] font-mono text-zinc-400">{pct}% · {hits}/{owed.length}</div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function RemindersCard({ arc }: { arc: Arc }) {
  const { askForReminders, notifPermission, reminderTest, reminders, remindersOn, remindersSet, remindersSupported, setReminderTime, testReminder, turnOffReminders } = arc
  const [open, setOpen] = useState(false)
  const summary = !remindersSupported
    ? 'Not available in this browser'
    : notifPermission === 'denied'
      ? 'Blocked for this site'
      : remindersSet
        ? REMINDER_SLOTS.filter(sl => reminders[sl]).map(sl => `${SLOT_LABELS[sl]} ${clockLabel(reminders[sl])}`).join(' · ')
        : 'Off'
  return (
    <div className={`${CARD} p-4`}>
      <Disclosure open={open} onToggle={() => setOpen(v => !v)} title={<>Reminders <span className="ml-1 text-[11px] font-mono font-normal text-zinc-500">{summary}</span></>} lead={<IconChip icon={remindersOn ? Bell : BellOff} size={36} />}>
        {remindersSupported && (
          <div className="flex justify-end">
            {remindersSet
              ? <button onClick={turnOffReminders} className={buttonClass('ghost', 'sm')}>Turn both off</button>
              : <button onClick={askForReminders} className={buttonClass('primary', 'sm')}>Turn on reminders</button>}
          </div>
        )}
        {remindersSupported && (
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {REMINDER_SLOTS.map(slot => {
              const on = reminders[slot] !== null
              return (
                <div key={slot} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] text-zinc-300">{SLOT_LABELS[slot]}</span>
                    <Switch checked={on} onCheckedChange={v => setReminderTime(slot, v ? DEFAULT_REMINDERS[slot] : null)} ariaLabel={`${SLOT_LABELS[slot]} reminder`} size="sm" />
                  </div>
                  {on && (
                    <input
                      type="time"
                      aria-label={`${SLOT_LABELS[slot]} reminder time`}
                      value={reminders[slot] ?? DEFAULT_REMINDERS[slot] ?? ''}
                      onClick={openNativePicker}
                      onChange={e => setReminderTime(slot, e.target.value || null)}
                      className="mt-2 w-full appearance-none rounded-xl border border-zinc-800 bg-zinc-900 px-3 min-h-11 text-base sm:text-sm text-zinc-200"
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
        {remindersSupported && remindersSet && notifPermission !== 'granted' && (
          <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 flex flex-wrap items-center gap-3">
            <span className="text-[13px] text-zinc-300 min-w-0 flex-1">
              {notifPermission === 'denied'
                ? 'These times are saved, but notifications are blocked for this site.'
                : 'These times are saved. Your browser has not been asked for permission yet.'}
            </span>
            {notifPermission !== 'denied' && <button onClick={askForReminders} className={buttonClass('primary', 'sm')}>Allow notifications</button>}
          </div>
        )}
        <p className="mt-3 text-[13px] leading-6 text-zinc-500">
          {notifPermission === 'denied'
            ? 'You blocked notifications for this site. Allow them again in your browser settings, then reload.'
            : !remindersSupported
              ? 'This browser has no web notifications. On an iPhone they work once the app is on your home screen.'
              : 'They fire only while the app is open in a tab or installed. No server here, so nothing can wake a closed browser. Rest days and finished days stay quiet, and the sound is your own.'}
        </p>
        {remindersOn && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={testReminder} className={buttonClass('ghost', 'sm')}>Send a test</button>
            <span role="status" aria-live="polite" className="text-xs font-mono text-zinc-500">
              {reminderTest === 'sent' ? 'Sent. Check your notifications.' : reminderTest === 'failed' ? 'The browser refused it.' : ''}
            </span>
          </div>
        )}
      </Disclosure>
    </div>
  )
}

export function Tracker({ arc }: { arc: Arc }) {
  const { arcEnded, canRollOver, isWarmUp, nextArcCta, nextArcLabel, quote, runName, startNext, startOnboarding, stats } = arc
  return (
    <main id="main" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-5 sm:py-8">
      <h1 className="sr-only">Today</h1>
      {arcEnded && (
        <div className={`${CARD} mb-4 p-4`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-[17px] font-bold tracking-tight text-white">{isWarmUp ? 'Warm-up done.' : `${runName} is complete.`}</h2>
            <span className="text-[13px] text-zinc-400 tabular-nums">{stats.perfect} of {stats.scheduled} days perfect, {stats.rate}% of checks.</span>
          </div>
          <p className="mt-1.5 text-[13px] leading-6 text-zinc-500 max-w-[560px]">
            {canRollOver
              ? `${nextArcLabel} Same habits, empty grid. What you logged is kept and filed under past runs on your stats page.`
              : 'That window is closed. Set the next one whenever you are ready.'}
          </p>
          <div className={`mt-4 gap-2 ${canRollOver ? 'grid grid-cols-2 sm:max-w-[420px]' : 'flex'}`}>
            {canRollOver && <button onClick={startNext} className={buttonClass('primary', 'sm')}>{nextArcCta}</button>}
            <button onClick={() => startOnboarding()} className={buttonClass(canRollOver ? 'ghost' : 'primary', 'sm')}>{canRollOver ? 'Choose a plan' : 'Set up your next plan'}</button>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[360px_1fr] gap-4 items-start [&>*]:min-w-0">
        <div className="space-y-4 lg:sticky lg:top-[calc(4.5rem+env(safe-area-inset-top))]">
          <CheckIn arc={arc} />
          <WorkoutNext arc={arc} />
        </div>
        <div className="space-y-4">
          <StatTiles arc={arc} />
          <WinterStrip arc={arc} />
          <Grid arc={arc} />
        </div>
      </div>

      <figure className="mt-6 px-1 text-center">
        <blockquote className="text-[14px] leading-6 text-zinc-400 text-balance">{quote.text}</blockquote>
        <figcaption className="mt-1 text-[12px] text-zinc-600">{quote.author}</figcaption>
      </figure>

      <div className="mt-6 space-y-4">
        <RemindersCard arc={arc} />
        <DataCard arc={arc} />
      </div>
    </main>
  )
}
