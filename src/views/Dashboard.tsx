import { useState } from 'react'
import { ImageDown, Pencil, Share2, Trophy } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Page, PageHeading, buttonClass } from '@/components/app/Surface'
import { DataCard } from '@/components/app/DataCard'
import { HabitIcon } from '@/components/app/HabitIcon'
import { Ring } from '@/components/app/Ring'
import { TONE_BAR, dayTone } from '@/lib/tone'
import { daysBetween, yearNum } from '@/lib/date'
import type { ArcRecord } from '@/lib/types'

const CARD = 'rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6'
const EYEBROW = 'text-[11px] font-mono tracking-widest text-zinc-500'

/** Every day of the run as one small square, month by month. The whole year fits on a phone. */
function RunMap({ arc }: { arc: Arc }) {
  const { mark, months, setSelectedDate, goTo, today } = arc
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-white">The whole run</h2>
        <span className="text-xs font-mono text-zinc-500">{months.length} {months.length === 1 ? 'month' : 'months'}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-4">
        {months.map(m => (
          <div key={m.key}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] text-zinc-300">{m.label.split(' ')[0]}</span>
              <span className="text-[10px] font-mono text-zinc-600 tabular-nums">{m.perfect}/{m.scheduled}</span>
            </div>
            <div className="mt-1.5 grid grid-cols-[repeat(11,minmax(0,1fr))] gap-[3px]">
              {m.dates.map(d => (
                <button
                  key={d}
                  disabled={d > today}
                  onClick={() => { setSelectedDate(d); goTo('tracker') }}
                  aria-label={d}
                  title={d}
                  className={`aspect-square rounded-[2px] ${TONE_BAR[dayTone(mark(d), d, today)]} ${d === today ? 'ring-1 ring-win' : ''}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function recordName(r: ArcRecord): string {
  if (r.warmup) return 'Warm-up'
  return r.plan === 'year' ? String(yearNum(r.end)) : r.plan === 'winter' ? `Winter arc ${yearNum(r.end)}` : 'Arc'
}

export function Dashboard({ arc }: { arc: Arc }) {
  const { achievements, activeDays, allDates, effectiveHabits, end, goTo, history, isPerfectDay, longDate, mark, quote, quoteCredit, runName, setSettings, settings, share, start, startOnboarding, stats, today } = arc
  const [weeksOpen, setWeeksOpen] = useState(false)
  const weeks: string[][] = []
  for (let i = 0; i < allDates.length; i += 7) weeks.push(allDates.slice(i, i + 7))
  const thisWeek = today < start ? -1 : today > end ? weeks.length : Math.floor((daysBetween(start, today) - 1) / 7)
  const rows = weeks.map((week, wi) => {
    let checks = 0, owed = 0, perfect = 0, sched = 0
    for (const d of week) {
      const m = mark(d)
      if (m.rest) continue
      sched++; checks += m.done; owed += m.due
      if (isPerfectDay(d)) perfect++
    }
    return { wi, sched, perfect, pct: owed ? Math.round((checks / owed) * 100) : 0 }
  })
  return (
    <Page app>
      <PageHeading
        icon={Trophy}
        eyebrow="Stats"
        title={settings?.name ? `${settings.name}'s ${runName === 'Your arc' ? 'arc' : runName}` : runName}
        subtitle={`${longDate(start)} to ${longDate(end)} · ${effectiveHabits.length} ${effectiveHabits.length === 1 ? 'habit' : 'habits'} · ${activeDays.length === 7 ? 'every day' : `${activeDays.length} days a week`}`}
        actions={<button onClick={() => startOnboarding()} className={buttonClass('ghost', 'lg')}><Pencil size={14} /> Edit plan</button>}
      />

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 [&>*]:min-w-0">
        <div className={`${CARD} flex flex-col items-center`}>
          <div className={EYEBROW}>Hit rate so far</div>
          <div className="mt-4">
            <Ring pct={stats.rate} size={160} stroke={10}>
              <div className="text-center"><div className="text-[34px] font-bold text-white tabular-nums leading-none">{stats.rate}%</div><div className="mt-1 text-xs font-mono text-zinc-500 tabular-nums">{stats.totalChecked} checks</div></div>
            </Ring>
          </div>
          <div className="mt-5 w-full grid grid-cols-3 gap-2 text-center">
            {([['Perfect', stats.perfect], ['Streak', stats.streak], ['Best', stats.bestStreak]] as const).map(([k, v]) => (
              <div key={k} className="rounded-xl border border-zinc-800 bg-zinc-950 py-2.5">
                <div className="text-[17px] font-bold text-white tabular-nums leading-tight">{v}</div>
                <div className={EYEBROW}>{k}</div>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-4 w-full grid grid-cols-2 gap-2">
            <button onClick={() => share('native')} className={buttonClass('primary', 'md')}><Share2 size={14} /> Share</button>
            <button onClick={() => share('png')} className={buttonClass('secondary', 'md')}><ImageDown size={14} /> PNG</button>
          </div>
        </div>
        <div className={`${CARD} flex flex-col`}>
          <div className="flex items-center justify-between">
            <div className={EYEBROW}>Weekly</div>
            <button onClick={() => setWeeksOpen(v => !v)} aria-expanded={weeksOpen} className="inline-flex items-center min-h-11 px-3 -mr-3 text-[11px] font-mono text-zinc-400 hover:text-white transition">
              {weeksOpen ? 'Chart' : 'List'}
            </button>
          </div>
          {weeksOpen ? (
            <div className="mt-4 flex-1 space-y-1.5 max-h-[240px] overflow-y-auto overscroll-contain">
              {rows.map(r => (
                <div key={r.wi} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 flex items-center gap-3">
                  <span className="text-xs font-mono text-zinc-500 w-9 shrink-0">W{r.wi + 1}</span>
                  <span className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><span className="block h-full bg-white" style={{ width: `${r.pct}%` }} /></span>
                  <span className="text-xs font-mono text-white tabular-nums shrink-0">{r.perfect}/{r.sched}</span>
                  <span className="text-xs font-mono text-zinc-500 w-10 text-right tabular-nums shrink-0">{r.pct}%</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex-1 flex items-end gap-[2px] min-h-[120px]">
              {rows.map(r => (
                <div key={r.wi} title={`W${r.wi + 1}: ${r.perfect}/${r.sched} perfect, ${r.pct}%`} className="flex-1 flex flex-col justify-end h-full">
                  <div className={`w-full rounded-sm ${r.wi === thisWeek ? 'bg-win' : r.wi > thisWeek ? 'bg-zinc-800' : 'bg-white'}`} style={{ height: `${Math.max(2, r.pct)}%` }} />
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 text-[11px] font-mono text-zinc-500">{rows.length} weeks</div>
        </div>
        <div className={`${CARD} flex flex-col`}>
          <div className={EYEBROW}>Today</div>
          <blockquote className="mt-3 text-[15px] leading-6 text-zinc-200">
            {quote.text}
            <cite className="mt-2 block not-italic text-[13px] text-zinc-500">{quoteCredit}</cite>
          </blockquote>
          <div className="mt-auto pt-5 space-y-1">
            <label htmlFor="dash-name" className={EYEBROW}>Your name</label>
            <input
              id="dash-name"
              value={settings?.name ?? ''}
              onChange={e => setSettings(prev => (prev ? { ...prev, name: e.target.value || null } : prev))}
              placeholder="Optional"
              maxLength={40}
              className="w-full h-11 rounded-full bg-zinc-950 border border-zinc-800 px-4 text-base sm:text-sm text-white placeholder:text-zinc-500"
            />
          </div>
        </div>
      </div>

      <div className="mt-4"><RunMap arc={arc} /></div>

      <div className={`${CARD} mt-4`}>
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-white">Challenges</h2>
          <div className="text-xs font-mono text-zinc-500">{achievements.filter(a => a.unlock).length}/{achievements.length} unlocked</div>
        </div>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {achievements.map(a => (
            <div key={a.id} className={`rounded-xl border px-3 py-2.5 flex items-center gap-3 ${a.unlock ? 'bg-white border-white' : 'bg-zinc-950 border-zinc-800'}`}>
              <Ring pct={a.pct} size={40} stroke={3} light={a.unlock}>
                <span className={a.unlock ? 'text-zinc-900' : 'text-zinc-300'}><HabitIcon name={a.icon} size={14} /></span>
              </Ring>
              <div className="min-w-0 flex-1">
                <div className={`text-[14px] font-semibold truncate ${a.unlock ? 'text-zinc-900' : 'text-white'}`}>{a.label}</div>
                <div className={`text-xs truncate ${a.unlock ? 'text-zinc-600' : 'text-zinc-500'}`}>{a.desc}</div>
              </div>
              {a.unlock
                ? <button onClick={() => share('native', a)} aria-label={`Share ${a.label}`} className="shrink-0 w-10 h-10 -mr-1 grid place-items-center rounded-full text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200 transition"><Share2 size={15} /></button>
                : <span className="shrink-0 text-[11px] font-mono text-zinc-500 tabular-nums">{a.progress}</span>}
            </div>
          ))}
        </div>
      </div>

      {history.length > 0 && (
        <div className={`${CARD} mt-4`}>
          <h2 className="text-[15px] font-semibold text-white">Past runs</h2>
          <ul className="mt-3 divide-y divide-zinc-800">
            {history.map(r => (
              <li key={`${r.start}_${r.end}`} className="py-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-[14px] font-medium text-white">{recordName(r)}</span>
                <span className="text-[12px] font-mono text-zinc-500">{r.start} to {r.end}</span>
                <span className="ml-auto text-[12px] font-mono text-zinc-400 tabular-nums">{r.perfect}/{r.scheduled} perfect · {r.pct}% · best {r.best}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] leading-5 text-zinc-500">The days themselves are still in your data and in every export.</p>
        </div>
      )}

      <div className="mt-4"><DataCard arc={arc} /></div>
      <button onClick={() => goTo('tracker')} className={buttonClass('ghost', 'lg', 'mt-6 w-full sm:w-auto')}>Back to today</button>
    </Page>
  )
}
