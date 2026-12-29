import type { ComponentType } from 'react'
import { ArrowRight, BookOpen, Compass, Dumbbell, History, LayoutGrid, ListChecks, Pencil, Smartphone, Snowflake, Star } from 'lucide-react'
import { site } from '@/config'
import { NavLink } from '@/components/app/NavLink'
import type { Arc } from '@/hooks/useArc'
import type { View } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONS: Partial<Record<View, ComponentType<{ size?: number; className?: string }>>> = {
  tracker: ListChecks, dashboard: LayoutGrid, workout: Dumbbell, about: Snowflake, templates: BookOpen, resources: Compass,
}
const GROUPS = [{ id: 'app', title: 'Track' }, { id: 'learn', title: 'Learn' }] as const
const ROW = 'w-full h-12 px-3 rounded-xl flex items-center gap-3 text-[15px] text-left transition'

export function MobileNav({ arc }: { arc: Arc }) {
  const { goTo, hasData, installed, mobileMenuOpen, navLinks, setMobileMenuOpen, stars, startOnboarding, view } = arc
  if (!mobileMenuOpen) return null
  const quiet = cn(ROW, 'text-zinc-300 hover:bg-zinc-900 hover:text-white')
  return (
    <>
      <div
        data-fade
        onClick={() => setMobileMenuOpen(false)}
        className="lg:hidden fixed inset-0 z-20 bg-zinc-950/60 backdrop-blur-sm"
        style={{ top: 'calc(3.5rem + env(safe-area-inset-top))' }}
        aria-hidden="true"
      />
      <nav
        aria-label="Menu"
        data-drop
        className="lg:hidden fixed z-30 left-0 right-0 sm:left-auto sm:right-6 sm:w-[300px] sm:mt-2 max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top)-var(--tabbar))] overflow-y-auto overscroll-contain bg-zinc-950 border-b sm:border sm:rounded-2xl border-zinc-800 shadow-2xl px-3 pt-2 pb-3"
        style={{ top: 'calc(3.5rem + env(safe-area-inset-top))' }}
      >
        {GROUPS.map(g => {
          const links = navLinks.filter(l => l.group === g.id)
          if (!links.length) return null
          return (
            <div key={g.id} className="py-1">
              <div className="px-3 pt-2 pb-1 text-[11px] font-mono tracking-widest text-zinc-500">{g.title}</div>
              {links.map(l => {
                const Icon = ICONS[l.view]
                return (
                  <NavLink
                    key={l.label}
                    to={l.view}
                    go={goTo}
                    aria-current={l.active ? 'page' : undefined}
                    className={cn(ROW, l.active ? 'bg-zinc-900 text-white font-medium' : 'text-zinc-300 hover:bg-zinc-900 hover:text-white')}
                  >
                    {Icon ? <Icon size={16} className={l.active ? 'text-white' : 'text-zinc-500'} /> : null}
                    {l.label}
                    {l.active ? <span className="ml-auto w-1.5 h-1.5 rounded-full bg-win" /> : null}
                  </NavLink>
                )
              })}
            </div>
          )
        })}
        <div className="mt-1 pt-2 border-t border-zinc-800">
          <button onClick={() => { setMobileMenuOpen(false); startOnboarding() }} className={quiet}>
            {hasData ? <Pencil size={16} className="text-zinc-500" /> : <ArrowRight size={16} className="text-zinc-500" />}
            {hasData ? 'Edit plan and habits' : 'Set up your plan'}
          </button>
          {!installed && view !== 'install' && (
            <NavLink to="install" go={goTo} className={quiet}><Smartphone size={16} className="text-zinc-500" /> Install as an app</NavLink>
          )}
          <NavLink to="changelog" go={goTo} className={quiet}>
            <History size={16} className="text-zinc-500" /> Changelog
            <span className="ml-auto text-[11px] font-mono text-zinc-600 tabular-nums">v{import.meta.env.VITE_APP_VERSION}</span>
          </NavLink>
          <a href={site.support.github} target="_blank" rel="noreferrer" className={cn(ROW, 'text-zinc-400 hover:bg-zinc-900 hover:text-white')}>
            <Star size={16} className="text-zinc-500" /> Star on GitHub
            {stars !== null ? <span className="ml-auto text-[11px] font-mono text-zinc-600 tabular-nums">{stars.toLocaleString()}</span> : null}
          </a>
        </div>
      </nav>
    </>
  )
}
