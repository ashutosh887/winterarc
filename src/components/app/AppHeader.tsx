import { ArrowRight, Menu, Pencil, Star, X } from 'lucide-react'
import { site } from '@/config'
import { Logo } from '@/components/app/Ring'
import { NavLink } from '@/components/app/NavLink'
import type { Arc } from '@/hooks/useArc'

const QUIET = 'hidden lg:inline-flex h-8 px-2.5 rounded-lg items-center gap-1.5 text-[13px] font-medium text-zinc-400 hover:text-white hover:bg-zinc-900 transition'

export function AppHeader({ arc }: { arc: Arc }) {
  const { goTo, hasData, loadStars, mobileMenuOpen, navLinks, setMobileMenuOpen, stars, startOnboarding } = arc
  return (
    <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur border-b border-zinc-800 pt-[env(safe-area-inset-top)]">
      <div className="max-w-[1040px] mx-auto px-5 sm:px-6 h-14 flex items-center gap-8">
        <NavLink to="landing" go={goTo} aria-label={`${site.name} home`} className="flex self-stretch items-center gap-2.5 shrink-0">
          <Logo size={24} />
          <span className="font-semibold tracking-[0.16em] text-[13px] text-white">{site.name.toUpperCase()}</span>
        </NavLink>
        <nav className="hidden lg:flex self-stretch items-stretch gap-5">
          {navLinks.map(l => (
            <NavLink
              key={l.label}
              to={l.view}
              go={goTo}
              aria-current={l.active ? 'page' : undefined}
              className={`relative inline-flex items-center text-[13px] font-medium transition ${l.active ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              {l.label}
              {l.active ? <span className="absolute inset-x-0 -bottom-px h-px bg-win" /> : null}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <a href={site.support.github} target="_blank" rel="noopener noreferrer" onPointerEnter={loadStars} onFocus={loadStars} aria-label={`Star ${site.name} on GitHub`} className={QUIET}>
            <Star size={13} /> {stars === null ? 'Star' : stars.toLocaleString()}
          </a>
          {hasData ? (
            <button onClick={() => startOnboarding()} className={QUIET}>
              <Pencil size={13} /> Edit plan
            </button>
          ) : (
            <button onClick={() => startOnboarding()} className="h-8 px-3.5 ml-1 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold bg-white text-zinc-900 hover:bg-zinc-200 transition">
              Start <ArrowRight size={13} />
            </button>
          )}
          <button onClick={() => setMobileMenuOpen(v => !v)} aria-label="Menu" aria-expanded={mobileMenuOpen} className="lg:hidden shrink-0 w-10 h-10 -mr-2 grid place-items-center rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-900 transition">
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
    </header>
  )
}
