import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { site } from '@/config'
import { Logo } from '@/components/app/Ring'
import { NavLink } from '@/components/app/NavLink'
import type { Arc } from '@/hooks/useArc'
import type { View } from '@/lib/types'
import { daysBetween, yearNum, yearRange } from '@/lib/date'

const LINK = 'inline-flex items-center min-h-10 text-[14px] text-zinc-400 hover:text-white transition'

/**
 * The run at the size of a footer. One square a day when the run is a month to
 * a season long, a bar otherwise. With no plan it shows the calendar year.
 */
function RunStrip({ arc }: { arc: Arc }) {
  const { goTo, hasData, longDate, runName, startOnboarding, today } = arc
  // With no plan there is no run to show, so the strip shows where the calendar year is.
  const year = yearRange(yearNum(today))
  const start = hasData ? arc.start : year.start
  const end = hasData ? arc.end : year.end
  const total = Math.max(1, daysBetween(start, end))
  const day = today < start ? 0 : today > end ? total : daysBetween(start, today)
  const name = hasData ? runName : String(yearNum(today))
  const label = day === 0 ? `${name} starts ${longDate(start)}` : today > end ? `${name} is done` : `${name}, day ${day} of ${total}`
  const left = day === 0 ? `${daysBetween(today, start) - 1} days to go` : today > end ? `${total} days` : `${total - day} left`
  // One square a day only reads well for a run of a month to a season. Shorter or longer gets a bar.
  const squares = total >= 28 && total <= 124

  return (
    <button
      onClick={hasData ? () => goTo('tracker') : () => startOnboarding()}
      aria-label={`${label}. ${hasData ? 'Open today' : 'Set up your plan'}`}
      className="group block w-full text-left"
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-[13px] font-medium text-zinc-200 group-hover:text-white transition">{label}</span>
        <span className="text-[12px] font-mono text-zinc-500 tabular-nums">{left}</span>
      </span>
      {squares ? (
        <span
          aria-hidden
          style={{ '--half': Math.ceil(total / 2), '--all': total } as CSSProperties}
          className="mt-3 grid gap-[3px] grid-cols-[repeat(var(--half),minmax(0,1fr))] lg:grid-cols-[repeat(var(--all),minmax(0,1fr))]"
        >
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`aspect-square rounded-[2px] ${i + 1 < day ? 'bg-zinc-300' : i + 1 === day ? 'bg-win' : 'bg-zinc-800/80'}`} />
          ))}
        </span>
      ) : (
        <span aria-hidden className="mt-3 block h-2 rounded-full bg-zinc-800 overflow-hidden">
          <span className="block h-full bg-zinc-300" style={{ width: `${(day / total) * 100}%` }} />
        </span>
      )}
    </button>
  )
}

export function AppFooter({ arc }: { arc: Arc }) {
  const { goTo, hasData } = arc
  const version = import.meta.env.VITE_APP_VERSION
  const go = (label: string, to: View) => <NavLink key={label} to={to} go={goTo} className={LINK}>{label}</NavLink>
  const out = (label: string, href: string) => <a key={label} href={href} target="_blank" rel="noreferrer" className={LINK}>{label}</a>
  const columns = [
    { title: 'Track', links: [...(hasData ? [go('Today', 'tracker'), go('Stats', 'dashboard')] : []), go('Workout', 'workout'), go('Templates', 'templates')] },
    { title: 'Learn', links: [go('What is a winter arc', 'about'), go('Resources', 'resources'), go('Install as an app', 'install'), go('Changelog', 'changelog')] },
    { title: 'Project', links: [out('GitHub', site.support.github), out('Contribute', site.support.github + '/blob/main/CONTRIBUTING.md'), go('Feedback', 'feedback'), out('X', `https://x.com/${site.author.handle}`)] },
  ]
  return (
    <footer className="mt-20 border-t border-zinc-800 bg-zinc-950" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + var(--tabbar))' }}>
      <div className="max-w-[1040px] mx-auto px-5 sm:px-6">
        <div className="py-8 border-b border-zinc-800/70">
          <RunStrip arc={arc} />
        </div>

        <div className="py-10 grid gap-x-8 gap-y-10 grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <NavLink to="landing" go={goTo} className="flex items-center min-h-11 gap-2.5">
              <Logo size={24} />
              <span className="font-semibold tracking-[0.16em] text-[13px] text-white">{site.name.toUpperCase()}</span>
            </NavLink>
            <p className="mt-2 text-[14px] leading-6 text-zinc-500 max-w-[260px]">A habit tracker for the whole year. Free, no account, and everything you log stays in this browser.</p>
          </div>
          {columns.map(c => (
            <nav key={c.title} aria-label={c.title}>
              <div className="text-[12px] font-mono text-zinc-600">{c.title}</div>
              <div className="mt-2 flex flex-col items-start">{c.links}</div>
            </nav>
          ))}
        </div>

        <div className="py-5 border-t border-zinc-800/70 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[12px] text-zinc-500">
          <NavLink to="changelog" go={goTo} className="inline-flex items-center gap-2 min-h-9 rounded-full border border-zinc-800 bg-zinc-900 pl-1.5 pr-3 text-zinc-300 hover:border-zinc-700 hover:text-white transition">
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-200 tabular-nums">v{version}</span>
            Changelog
          </NavLink>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-14 sm:pr-0">
            <span>
              Made by{' '}
              <a href={site.author.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 min-h-9 font-medium text-zinc-200 hover:text-white transition">
                {site.author.alias} <ArrowUpRight size={12} className="text-zinc-500" />
              </a>
            </span>
            <span aria-hidden className="text-zinc-700">·</span>
            <a href={`${site.support.github}/blob/main/LICENSE`} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-9 hover:text-zinc-300 transition">MIT license</a>
            <span aria-hidden className="hidden sm:inline text-zinc-700">·</span>
            <span className="w-full sm:w-auto">© {new Date().getFullYear()} {site.name}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
