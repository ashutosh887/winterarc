import { ArrowRight, Bell, CalendarRange, Check, Database, Dumbbell, ExternalLink, HelpCircle, LayoutGrid, Lock, Moon, Snowflake, Target, Trophy, Zap } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Eyebrow, IconChip, buttonClass } from '@/components/app/Surface'
import { HabitIcon } from '@/components/app/HabitIcon'
import { NavLink } from '@/components/app/NavLink'
import { Ring } from '@/components/app/Ring'
import { FAQ } from '@/lib/faq'
import { site } from '@/config'

const CARD = 'rounded-2xl border border-zinc-800 bg-zinc-900'

/** A field of day squares behind the headline, some of them done. One pattern and a few rects, no script. */
const LIT = Array.from({ length: 48 * 27 }, (_, i) => i).filter(i => (i * 2654435761 % 4294967296) / 4294967296 < 0.07)

function HeroArt() {
  return (
    <svg aria-hidden viewBox="0 0 720 405" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 w-full h-full opacity-[0.22] pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]">
      <defs>
        <pattern id="hero-days" width="15" height="15" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="11" height="11" rx="2.5" fill="#3f3f46" /></pattern>
      </defs>
      <rect width="720" height="405" fill="url(#hero-days)" />
      {LIT.map(i => <rect key={i} x={(i % 48) * 15 + 2} y={Math.floor(i / 48) * 15 + 2} width="11" height="11" rx="2.5" fill="#e4e4e7" />)}
    </svg>
  )
}

export function Landing({ arc }: { arc: Arc }) {
  const { goTo, hasData, longDate, recommended, season, startOnboarding, today, winterArc, winterOpens } = arc
  const seasonNote = season === 'live'
    ? `Winter arc is running until ${longDate(winterArc.end)}.`
    : season === 'warmup'
      ? `Winter arc starts ${longDate(winterArc.start)}. Warm-ups are open now.`
      : `Winter arc opens ${longDate(winterOpens)}, and it is part of every year plan.`
  const plans = [
    {
      icon: Trophy, title: 'Entire year', tag: 'Most people pick this',
      body: 'January 1 to December 31, or from today to the end of this year. One grid, twelve months, and the winter arc is counted inside it.',
      foot: recommended.range.start === today ? `${recommended.label}, from today` : `${recommended.label} starts ${longDate(recommended.range.start)}`,
    },
    {
      icon: CalendarRange, title: 'Partial', tag: 'Any length',
      body: 'Thirty, sixty or ninety days from today, or any two dates you choose. Good for a first run or one specific goal.',
      foot: '30 · 60 · 90 days, or your own dates',
    },
    {
      icon: season === 'closed' ? Lock : Snowflake, title: 'Winter arc', tag: season === 'closed' ? 'In season only' : 'Open now',
      body: 'October 1 to December 31. The last 92 days of the year, while most people ease off. It unlocks each year 45 days before it starts.',
      foot: seasonNote,
    },
  ]
  const cta = hasData ? 'Open today' : 'Start free'
  const primary = hasData ? () => goTo('tracker') : () => startOnboarding()
  return (
    <main id="main">
      <section className="relative isolate overflow-hidden aurora">
        <HeroArt />
        <div className="max-w-[1040px] mx-auto px-5 sm:px-6 min-h-[calc(92svh-3.5rem-env(safe-area-inset-top))] flex flex-col justify-center py-14 sm:py-16">
          <div data-stagger className="text-center">
            <div data-rise className="mb-7">
              <NavLink to="changelog" go={goTo} className="inline-flex items-center gap-2 min-h-9 rounded-full border border-zinc-800 bg-zinc-900/80 backdrop-blur pl-1.5 pr-3.5 text-[12px] text-zinc-300 hover:border-zinc-700 hover:text-white transition">
                <span className="rounded-full bg-win text-zinc-950 px-2 py-0.5 text-[10px] font-mono font-bold">v2</span>
                {site.formerName} is now {site.name}, all year <ArrowRight size={12} />
              </NavLink>
            </div>
            <h1 data-rise className="font-[800] tracking-[-0.045em] leading-[0.9] text-[40px] min-[380px]:text-[46px] sm:text-[84px] lg:text-[100px] text-white">
              Win the day.<br />
              <span className="text-win">Stack the year.</span>
            </h1>
            <p data-rise className="mt-6 text-[18px] sm:text-[22px] font-medium text-zinc-300 max-w-[620px] mx-auto text-balance">
              A habit tracker for all twelve months. Winter arc included.
            </p>
            <p data-rise className="mt-3 max-w-[520px] mx-auto text-[15px] leading-6 text-zinc-500">
              Pick a few habits and check them off daily. Free, no account, and nothing ever leaves your browser.
            </p>

            <div data-rise className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button onClick={primary} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>{cta} <ArrowRight size={16} /></button>
              <button onClick={() => goTo('workout')} className={buttonClass('ghost', 'lg', 'w-full sm:w-auto')}>
                <Dumbbell size={15} /> {hasData ? 'Open workout' : 'Track workouts only'}
              </button>
            </div>

            <ul data-rise className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[12px] font-mono text-zinc-500">
              {['Free for everyone', 'No sign-up', 'Works offline', 'A year in about 1 KB'].map(t => (
                <li key={t} className="inline-flex items-center gap-1.5"><Check size={12} className="text-win" /> {t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="plans" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12 scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]">
        <Eyebrow icon={CalendarRange}>Three plans</Eyebrow>
        <h2 className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-tight text-white">Pick how long you are in for.</h2>
        <p className="mt-1.5 text-sm text-zinc-500 max-w-[560px]">Same habits and the same grid whichever you choose. You can change the plan later without losing a day.</p>
        <div data-stagger className="mt-6 grid md:grid-cols-3 gap-3">
          {plans.map((p, i) => (
            <div data-rise key={p.title} className={`${CARD} p-5 flex flex-col`}>
              <div className="flex items-center gap-3">
                <IconChip icon={p.icon} active={i === 0} />
                <span className="ml-auto rounded-full border border-zinc-800 px-2 py-0.5 text-[10px] font-mono text-zinc-400">{p.tag}</span>
              </div>
              <h3 className="mt-3 text-[16px] font-semibold text-white">{p.title}</h3>
              <p className="mt-1.5 text-[14px] leading-6 text-zinc-400 flex-1">{p.body}</p>
              <div className="mt-4 pt-3 border-t border-zinc-800 text-[11px] font-mono text-zinc-500">{p.foot}</div>
            </div>
          ))}
        </div>
        {!hasData && <button onClick={() => startOnboarding()} className={buttonClass('secondary', 'md', 'mt-5 w-full sm:w-auto')}>Choose a plan <ArrowRight size={14} /></button>}
      </section>

      <section className="max-w-[1040px] mx-auto px-5 sm:px-6 py-6">
        <div data-rise className={`relative ${CARD} overflow-hidden`}>
          <div className="flex items-center justify-between px-4 py-3 bg-zinc-950">
            <div className="text-[11px] font-mono tracking-widest text-zinc-500">Preview</div>
            <div className="text-[11px] font-mono text-zinc-600">Sample data · tap to start</div>
          </div>
          <div className="grid md:grid-cols-[300px_1fr] gap-0">
            <div className="p-4 bg-zinc-950/40">
              <div className="flex items-center justify-between">
                <div><div className="text-[15px] font-bold text-white">Today</div><div className="text-[11px] font-mono text-zinc-500">2027 · day 74 of 365</div></div>
                <Ring pct={60} size={40} stroke={3}><span className="text-[10px] font-mono font-bold text-zinc-300">60%</span></Ring>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => (
                  <div key={i} className={`flex flex-col items-center gap-1 rounded-lg py-1 ${i === 3 ? 'bg-zinc-800' : ''}`}>
                    <span className={`text-[9px] font-mono ${i === 3 ? 'text-win' : 'text-zinc-600'}`}>{l}</span>
                    <span className={`w-6 h-6 rounded-full border text-[10px] font-mono grid place-items-center ${i < 2 ? 'bg-white border-white text-zinc-900' : i === 2 ? 'bg-zinc-300 border-zinc-300 text-zinc-900' : i === 3 ? 'bg-zinc-800 border-zinc-700 text-zinc-200' : 'bg-zinc-900 border-zinc-800 text-zinc-600'}`}>{12 + i}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {[
                  { n: 'Gym / Train', icon: 'dumbbell', d: true },
                  { n: 'Sleep 7.5h', icon: 'moon', d: true },
                  { n: 'No sugar', icon: 'salad', d: true },
                  { n: 'Deep work 90m', icon: 'target', d: false },
                  { n: 'Read 10 pages', icon: 'bookopen', d: false },
                ].map(r => (
                  <div key={r.n} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] ${r.d ? 'bg-white text-zinc-900 border-white' : 'bg-zinc-900 text-zinc-400 border-zinc-800'}`}>
                    <span className={`w-6 h-6 rounded-full grid place-items-center ${r.d ? 'bg-zinc-900 text-white' : 'bg-zinc-800 text-zinc-400'}`}><HabitIcon name={r.icon} size={12} /></span>
                    <span className="font-medium truncate flex-1">{r.n}</span>
                    <span className={`w-4 h-4 rounded-full border grid place-items-center ${r.d ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-700'}`}>{r.d ? <Check size={10} /> : null}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { k: 'Day', v: '74', sub: 'of 365', pct: 20 },
                  { k: 'Perfect', v: '51', sub: 'of 63 so far', pct: 81 },
                  { k: 'Hit rate', v: '88%', sub: '277 checks', pct: 88 },
                  { k: 'Streak', v: '9', sub: 'best 14', pct: 64 },
                ].map(st => (
                  <div key={st.k} className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 flex items-center gap-2">
                    <Ring pct={st.pct} size={34} stroke={3}><span className="text-[8px] font-mono font-bold text-white">{st.pct}</span></Ring>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-zinc-500">{st.k}</div>
                      <div className="text-[14px] font-bold text-white leading-tight tabular-nums">{st.v}</div>
                      <div className="text-[10px] font-mono text-zinc-600 truncate">{st.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[11px] font-mono tracking-widest text-zinc-500">March</span>
                <span className="text-[11px] font-mono text-zinc-600 tabular-nums">9/11</span>
              </div>
              <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-1.5">
                {Array.from({ length: 31 }, (_, i) => {
                  const rest = i % 7 === 6
                  const v = rest ? 'rest' : i < 10 ? 'perfect' : i < 12 ? 'partial' : i < 13 ? 'miss' : i < 14 ? 'perfect' : 'future'
                  const cls = v === 'perfect' ? 'bg-white border-white' : v === 'partial' ? 'bg-zinc-300 border-zinc-300' : v === 'miss' ? 'bg-red-500/15 border-red-500/20' : v === 'rest' ? 'bg-zinc-950 border-zinc-800/70' : 'bg-zinc-800/40 border-zinc-800'
                  return <div key={i} className={`h-7 sm:h-8 rounded-md border ${cls}`} />
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono text-zinc-600">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-white border border-white" /> all</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-zinc-300 border border-zinc-300" /> some</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500/15 border border-red-500/20" /> missed</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-zinc-950 border border-zinc-800" /> rest</span>
              </div>
            </div>
          </div>
          <button type="button" onClick={primary} aria-label={hasData ? 'Open your tracker' : 'Start free'} className="absolute inset-0 rounded-2xl transition hover:bg-white/[0.02] active:bg-white/[0.04]" />
        </div>
      </section>

      <section id="features" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12 scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]">
        <Eyebrow icon={LayoutGrid}>Features</Eyebrow>
        <h2 className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-tight text-white">Stay honest.</h2>
        <p className="mt-1.5 text-sm text-zinc-500 max-w-[560px]">The grid is the point. Everything else is optional.</p>

        <div className="mt-8 grid md:grid-cols-2 gap-4">
          <div className={`${CARD} md:col-span-2 overflow-hidden grid md:grid-cols-2`}>
            <div className="p-5 sm:p-6 flex flex-col justify-center">
              <IconChip icon={Check} active />
              <h3 className="mt-3 text-[15px] font-semibold text-white">The grid does not lie</h3>
              <p className="mt-2 text-[14px] leading-6 text-zinc-400">One square a day. White is every habit done, grey is some, red is none. You can fill in a day you forgot to log, but not one that has not happened yet.</p>
              <div className="mt-4 text-[11px] font-mono text-zinc-500">No streak freezes · No partial credit</div>
            </div>
            <div className="bg-zinc-950 p-5 grid place-items-center" aria-hidden>
              <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 w-full max-w-[360px]">
                {Array.from({ length: 56 }, (_, i) => {
                  const c = i < 18 ? 'bg-white border-white' : i < 22 ? 'bg-zinc-300 border-zinc-300' : i < 24 ? 'bg-red-500/15 border-red-500/20' : i < 31 ? 'bg-white border-white' : 'bg-zinc-800 border-zinc-800'
                  return <div key={i} className={`aspect-square rounded-sm border ${c}`} />
                })}
              </div>
            </div>
          </div>

          <div className={`${CARD} p-5 sm:p-6 flex flex-col`}>
            <IconChip icon={Database} />
            <h3 className="mt-3 text-[15px] font-semibold text-white">A whole year in about 1 KB</h3>
            <p className="mt-2 text-[14px] leading-6 text-zinc-400">Each day is packed into a few characters, so twelve months of checks weigh less than this paragraph. The app shows you the exact number, and exports the lot as a file whenever you want it.</p>
            <div className="mt-auto pt-4 text-[11px] font-mono text-zinc-500">Stored on your device · Backup and CSV export</div>
          </div>
          <div className={`${CARD} p-5 sm:p-6 flex flex-col`}>
            <IconChip icon={Trophy} />
            <h3 className="mt-3 text-[15px] font-semibold text-white">Rings for each habit</h3>
            <div className="mt-3 flex items-center gap-5" aria-hidden>
              <Ring pct={72} size={60}><span className="text-[11px] font-bold text-white">72%</span></Ring>
              <div className="space-y-1.5 text-[13px] text-zinc-300">
                <div className="flex items-center gap-2"><Dumbbell size={13} /> Gym 72%</div>
                <div className="flex items-center gap-2"><Moon size={13} /> Sleep 84%</div>
                <div className="flex items-center gap-2"><Target size={13} /> Work 61%</div>
              </div>
            </div>
            <p className="mt-3 text-[14px] leading-6 text-zinc-400">See which habit is dragging and which one runs itself.</p>
          </div>

          <div className={`${CARD} md:col-span-2 overflow-hidden grid md:grid-cols-2`}>
            <div className="p-5 sm:p-6 flex flex-col justify-center">
              <IconChip icon={Dumbbell} />
              <h3 className="mt-3 text-[15px] font-semibold text-white">A workout plan you tick off</h3>
              <p className="mt-2 text-[14px] leading-6 text-zinc-400">Three plans to pick from, or copy one and make it yours. Sessions are numbered, not dated, so a missed day never restarts anything. Finishing one ticks the training habit for today.</p>
              <div className="mt-4 text-[11px] font-mono text-zinc-500">Works on its own · Weekly bodyweight targets</div>
              <NavLink to="workout" go={goTo} className={buttonClass('secondary', 'sm', 'mt-5 self-start')}>Open the workout plan <ArrowRight size={14} /></NavLink>
            </div>
            <div className="bg-zinc-950 p-5 sm:p-6 grid place-items-center" aria-hidden>
              <div className="w-full max-w-[340px]">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500"><span>Cycle 1</span><span>Next up: Day 3</span></div>
                <div className="mt-2 grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map(n => (
                    <span key={n} className={`h-9 rounded-lg border grid place-items-center text-[12px] font-mono font-bold ${n < 3 ? 'bg-white border-white text-zinc-900' : n === 3 ? 'border-zinc-500 text-white' : 'border-zinc-800 text-zinc-600'}`}>
                      {n < 3 ? <Check size={13} /> : n}
                    </span>
                  ))}
                </div>
                <div className="mt-3 space-y-1.5">
                  {[
                    { n: 'Barbell bench press', d: '3 × 6–8', on: true },
                    { n: 'Chest-supported row', d: '3 × 8–10', on: true },
                    { n: 'Lat pulldown', d: '2 × 8–12', on: false },
                  ].map(r => (
                    <div key={r.n} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] ${r.on ? 'bg-white text-zinc-900 border-white' : 'bg-zinc-900 text-zinc-300 border-zinc-800'}`}>
                      <span className={`w-4 h-4 shrink-0 rounded-full border grid place-items-center ${r.on ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-700'}`}>{r.on ? <Check size={10} /> : null}</span>
                      <span className="font-medium truncate">{r.n}</span>
                      <span className="ml-auto shrink-0 font-mono text-[12px]">{r.d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={`${CARD} p-5 sm:p-6 flex flex-col`}>
            <IconChip icon={Snowflake} />
            <h3 className="mt-3 text-[15px] font-semibold text-white">Winter arc, built in</h3>
            <p className="mt-2 text-[14px] leading-6 text-zinc-400">On a year plan, October 1 to December 31 is counted twice: once in your year and once as a winter arc with its own streak. Nothing to set up, and nothing resets.</p>
            <div className="mt-auto pt-4 text-[11px] font-mono text-zinc-500">{seasonNote}</div>
            <NavLink to="about" go={goTo} className={buttonClass('secondary', 'sm', 'mt-3 self-start')}>What a winter arc is <ArrowRight size={14} /></NavLink>
          </div>
          <div className={`${CARD} p-5 sm:p-6 flex flex-col`}>
            <IconChip icon={Bell} />
            <h3 className="mt-3 text-[15px] font-semibold text-white">One morning, one evening</h3>
            <p className="mt-2 text-[14px] leading-6 text-zinc-400">Optional reminders at times you set, using your own system sound. There is no push server, so they fire while {site.name} is open or installed. Rest days and finished days stay quiet.</p>
            <div className="mt-auto pt-4 text-[11px] font-mono text-zinc-500">Off until you turn them on</div>
          </div>

          <div className={`${CARD} md:col-span-2 overflow-hidden grid md:grid-cols-2`}>
            <div className="p-5 sm:p-6 flex flex-col justify-center">
              <IconChip icon={ExternalLink} />
              <h3 className="mt-3 text-[15px] font-semibold text-white">Share only if you want</h3>
              <p className="mt-2 text-[14px] leading-6 text-zinc-400">A PNG card for X or WhatsApp. It is drawn on your device, and nothing leaves until you tap share.</p>
              <div className="mt-4 text-[11px] font-mono text-zinc-500">X · WhatsApp · PNG</div>
            </div>
            <div className="bg-zinc-950 p-6 grid place-items-center" aria-hidden>
              <div className="w-full max-w-[320px] rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                <div className="text-[11px] font-mono tracking-widest text-zinc-500">{site.name.toUpperCase()} · 2027</div>
                <div className="mt-2 text-sm font-semibold text-white">Day 74 of 365 · 51 perfect · streak 9</div>
                <div className="mt-2 h-2 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full w-[88%] bg-white" /></div>
                <div className="mt-3 text-xs text-zinc-500">88% hit rate. No filter, no caption needed.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12 scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]">
        <div data-stagger>
          <div data-rise className="inline-flex items-center gap-2 text-[11px] font-mono tracking-widest text-zinc-500"><Zap size={12} className="text-win" /> How it works</div>
          <h2 data-rise className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-tight text-white">Set it up once. Then it is ten seconds a day.</h2>
          <p data-rise className="mt-2 text-sm text-zinc-500 max-w-[560px]">Yes or no. No partial credit, no streak insurance.</p>

          <ol className="mt-8 grid sm:grid-cols-3 gap-6">
            {[
              { n: '01', t: 'Pick a plan and habits', d: 'The whole year, a shorter run, or the winter arc when it is in season. Five habits is plenty. Past ten you are lying to yourself.' },
              { n: '02', t: 'Tap what you did', d: 'Open it, tick the day, close it. Backfill any past date, because forgetting to log is not the same as missing.' },
              { n: '03', t: 'Watch the grid fill', d: 'Red stays red, and tomorrow stays locked until it arrives. When a run ends, the next one is a single tap.' },
            ].map(s => (
              <li data-rise key={s.n} className="flex gap-4">
                <div className="text-[13px] font-mono tracking-widest text-zinc-500 pt-0.5">{s.n}</div>
                <div><h3 className="text-[14px] font-semibold text-white">{s.t}</h3><p className="mt-2 text-[14px] leading-6 text-zinc-400">{s.d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12 scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]">
        <Eyebrow icon={HelpCircle}>FAQ</Eyebrow>
        <h2 className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-tight text-white">Frequently asked questions</h2>
        {/* Two fixed columns, so opening an answer never moves the questions beside it. */}
        <div className="mt-6 grid md:grid-cols-2 gap-x-8 items-start">
          {[FAQ.slice(0, Math.ceil(FAQ.length / 2)), FAQ.slice(Math.ceil(FAQ.length / 2))].map((col, i) => (
            <div key={i}>
              {col.map(f => (
                <details key={f.q} className="group border-b border-zinc-800">
                  <summary className="flex items-center gap-3 min-h-[52px] py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[15px] font-medium text-white">
                    <span className="flex-1">{f.q}</span>
                    <span aria-hidden className="shrink-0 w-6 h-6 rounded-full border border-zinc-800 grid place-items-center text-zinc-400 text-[14px] leading-none transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 pr-9 text-[14px] leading-6 text-zinc-400">{f.a}</p>
                </details>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-[1040px] mx-auto px-5 sm:px-6 pt-4 pb-4">
        <div className={`${CARD} px-5 py-10 sm:py-14 text-center`}>
          <h2 className="text-[26px] sm:text-[36px] font-[800] tracking-[-0.03em] leading-[1.05] text-white text-balance">Day one is whenever you open it.</h2>
          <p className="mt-3 max-w-[460px] mx-auto text-[15px] leading-6 text-zinc-400">No account to make and nothing to pay. Setup takes about thirty seconds, and everything stays in this browser.</p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button onClick={primary} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>{cta} <ArrowRight size={16} /></button>
            <button onClick={() => goTo('workout')} className={buttonClass('ghost', 'lg', 'w-full sm:w-auto')}><Dumbbell size={15} /> {hasData ? 'Open workout' : 'Track workouts only'}</button>
          </div>
        </div>
      </section>
    </main>
  )
}
