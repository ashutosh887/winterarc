import { useEffect } from 'react'
import { Dumbbell, LayoutGrid, ListChecks, Menu } from 'lucide-react'
import { NavLink } from '@/components/app/NavLink'
import type { Arc } from '@/hooks/useArc'
import type { View } from '@/lib/types'

const TABS: { view: View; label: string; icon: typeof ListChecks; needsArc?: boolean }[] = [
  { view: 'tracker', label: 'Today', icon: ListChecks },
  { view: 'dashboard', label: 'Stats', icon: LayoutGrid, needsArc: true },
  { view: 'workout', label: 'Workout', icon: Dumbbell },
]

/**
 * The phone tab bar. It only appears for somebody who is using the app, so a
 * first visit to the landing page is not given app chrome it has no use for.
 */
export function BottomNav({ arc }: { arc: Arc }) {
  const { goTo, hasData, mobileMenuOpen, setMobileMenuOpen, usesWorkout, view } = arc
  const shown = hasData || usesWorkout || view === 'workout'

  useEffect(() => {
    if (shown) document.documentElement.dataset.tabbar = ''
    else delete document.documentElement.dataset.tabbar
    return () => { delete document.documentElement.dataset.tabbar }
  }, [shown])

  if (!shown) return null
  const item = 'relative flex-1 min-w-0 h-14 flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition'
  return (
    <nav aria-label="Sections" className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-[560px] mx-auto flex">
        {TABS.filter(t => hasData || !t.needsArc).map(t => {
          const active = view === t.view && !mobileMenuOpen
          return (
            <NavLink key={t.view} to={t.view} go={goTo} aria-current={active ? 'page' : undefined} className={`${item} ${active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
              {active ? <span className="absolute top-0 h-0.5 w-8 rounded-full bg-win" /> : null}
              <t.icon size={18} />
              {t.label}
            </NavLink>
          )
        })}
        <button onClick={() => setMobileMenuOpen(v => !v)} aria-expanded={mobileMenuOpen} className={`${item} ${mobileMenuOpen ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
          {mobileMenuOpen ? <span className="absolute top-0 h-0.5 w-8 rounded-full bg-win" /> : null}
          <Menu size={18} />
          More
        </button>
      </div>
    </nav>
  )
}
