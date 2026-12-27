import type { CSSProperties } from 'react'
import { site } from '@/config'
import { Logo } from '@/components/app/Ring'
import type { Arc } from '@/hooks/useArc'
import type { View } from '@/lib/types'
import { daysBetween } from '@/lib/date'

const LINK = 'inline-flex items-center min-h-10 text-[14px] text-zinc-400 hover:text-white transition'

/**
 * One square for every day of the run, filled up to today. It is the grid the
 * app is about, at the size of a footer: your arc when you have one, the
 * October to December winter arc when you do not.
 */
function SeasonStrip({ arc }: { arc: Arc }) {
  const { end, goTo, hasData, isWarmUp, longDate, start, startOnboarding, today, winterArc } = arc
  const from = hasData ? start : winterArc.start
  const to = hasData ? end : winterArc.end
  const total = Math.max(1, daysBetween(from, to))
  const day = today < from ? 0 : today > to ? total : daysBetween(from, today)
  const name = hasData ? (isWarmUp ? 'Your warm-up' : 'Your arc') : 'Winter arc'
  const label = day === 0 ? `${name} starts ${longDate(from)}` : day >= total && today > to ? `${name} is done` : `${name}, day ${day} of ${total}`
  const left = day === 0 ? `${daysBetween(today, from) - 1} days to go` : today > to ? `${total} days` : `${total - day} left`
  const squares = total <= 124

  return (
    <button
      onClick={hasData ? () => goTo('tracker') : startOnboarding}
      aria-label={`${label}. ${hasData ? 'Open the tracker' : 'Set up your arc'}`}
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
            <span key={i} className={`aspect-square rounded-[2px] ${i + 1 < day ? 'bg-zinc-300' : i + 1 === day ? 'bg-white ring-2 ring-white/25' : 'bg-zinc-800/80'}`} />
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
  const go = (label: string, to: View) => <button key={label} onClick={() => goTo(to)} className={LINK}>{label}</button>
  const out = (label: string, href: string) => <a key={label} href={href} target="_blank" rel="noreferrer" className={LINK}>{label}</a>
  const columns = [
    { title: 'Track', links: [...(hasData ? [go('Tracker', 'tracker'), go('Dashboard', 'dashboard')] : []), go('Workout', 'workout'), go('Templates', 'templates')] },
    { title: 'Learn', links: [go('What is a winter arc', 'about'), go('Resources', 'resources'), go('Install as an app', 'install'), go('Changelog', 'changelog')] },
    { title: 'Project', links: [out('GitHub', site.support.github), out('Contribute', site.support.github + '/blob/main/CONTRIBUTING.md'), go('Feedback', 'feedback'), out('X', 'https://x.com/ashutosh887_')] },
  ]
  return (
    <footer className="mt-20 border-t border-zinc-800 bg-zinc-950" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="max-w-[1040px] mx-auto px-5 sm:px-6">
        <div className="py-8 border-b border-zinc-800/70">
          <SeasonStrip arc={arc} />
        </div>

        <div className="py-10 grid gap-x-8 gap-y-10 grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <button onClick={() => goTo('landing')} className="flex items-center min-h-11 gap-2.5">
              <Logo size={24} />
              <span className="font-semibold tracking-[0.16em] text-[13px] text-white">WINTERARC</span>
            </button>
            <p className="mt-2 text-[14px] leading-6 text-zinc-500 max-w-[260px]">Set your dates and keep the grid honest. Everything you log stays in this browser.</p>
          </div>
          {columns.map(c => (
            <nav key={c.title} aria-label={c.title}>
              <div className="text-[12px] font-mono text-zinc-600">{c.title}</div>
              <div className="mt-2 flex flex-col items-start">{c.links}</div>
            </nav>
          ))}
        </div>

        <div className="py-5 border-t border-zinc-800/70 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[12px] text-zinc-500">
          <button onClick={() => goTo('changelog')} className="inline-flex items-center gap-2 min-h-9 rounded-full border border-zinc-800 bg-zinc-900 pl-1.5 pr-3 text-zinc-300 hover:border-zinc-700 hover:text-white transition">
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-200 tabular-nums">v{version}</span>
            Changelog
          </button>
          <span>
            Made by <a href={site.author.url} target="_blank" rel="noreferrer" className="text-zinc-300 hover:text-white transition">{site.author.name}</a>. MIT licensed, {new Date().getFullYear()}.
          </span>
        </div>
      </div>
    </footer>
  )
}
