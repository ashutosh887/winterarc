import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, ArrowUp, Smartphone, X } from 'lucide-react'
import { useArc, type Arc } from '@/hooks/useArc'
import { AppHeader } from '@/components/app/AppHeader'
import { MobileNav } from '@/components/app/MobileNav'
import { BottomNav } from '@/components/app/BottomNav'
import { AppFooter } from '@/components/app/AppFooter'
import { buttonClass } from '@/components/app/Surface'
import { DataCard } from '@/components/app/DataCard'

const About = lazy(() => import('@/views/About').then(m => ({ default: m.About })))
const Dashboard = lazy(() => import('@/views/Dashboard').then(m => ({ default: m.Dashboard })))
const Feedback = lazy(() => import('@/views/Feedback').then(m => ({ default: m.Feedback })))
const Install = lazy(() => import('@/views/Install').then(m => ({ default: m.Install })))
const Landing = lazy(() => import('@/views/Landing').then(m => ({ default: m.Landing })))
const Resources = lazy(() => import('@/views/Resources').then(m => ({ default: m.Resources })))
const Templates = lazy(() => import('@/views/Templates').then(m => ({ default: m.Templates })))
const Changelog = lazy(() => import('@/views/Changelog').then(m => ({ default: m.Changelog })))
const Workout = lazy(() => import('@/views/Workout').then(m => ({ default: m.Workout })))
const Tracker = lazy(() => import('@/views/Tracker').then(m => ({ default: m.Tracker })))
// Dialogs are fetched the first time one opens, so nobody downloads setup or sharing just to check a habit.
const OnboardingDialog = lazy(() => import('@/components/app/OnboardingDialog').then(m => ({ default: m.OnboardingDialog })))
const ShareDialog = lazy(() => import('@/components/app/Dialogs').then(m => ({ default: m.ShareDialog })))
const ResetDialog = lazy(() => import('@/components/app/Dialogs').then(m => ({ default: m.ResetDialog })))

/** Owns its own scroll state, so scrolling never re-renders the app. */
function ScrollTop({ lift }: { lift: string }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!shown) return null
  return (
    <button data-fade onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top" className="fixed right-5 z-20 w-11 h-11 rounded-full border border-zinc-800 bg-zinc-900/90 backdrop-blur text-zinc-300 grid place-items-center shadow-lg hover:bg-zinc-800 hover:text-white transition" style={{ bottom: `calc(${lift} + var(--tabbar) + env(safe-area-inset-bottom))` }}>
      <ArrowUp size={16} />
    </button>
  )
}

function NoPlan({ arc }: { arc: Arc }) {
  const { goTo, longDate, recommended, startOnboarding, today } = arc
  const { range, label } = recommended
  return (
    <main id="main" className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
        <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 text-white grid place-items-center mx-auto"><ArrowRight size={18} /></div>
        <h1 className="mt-4 text-[22px] font-bold tracking-tight text-white">Nothing to track yet</h1>
        <p className="mt-2 text-sm text-zinc-500">Pick a plan and a few habits. It takes 30 seconds.</p>
        <p className="mt-1.5 text-[13px] leading-6 text-zinc-500 max-w-[420px] mx-auto">
          Setup opens on {label}, {range.start === today ? `from today to ${longDate(range.end)}` : `${longDate(range.start)} to ${longDate(range.end)}`}. A shorter run or your own dates work too.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button onClick={() => startOnboarding()} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>Set up your plan <ArrowRight size={14} /></button>
          <button onClick={() => goTo('workout')} className={buttonClass('ghost', 'lg', 'w-full sm:w-auto')}>Track workouts only</button>
        </div>
      </div>
      <div className="mt-4"><DataCard arc={arc} /></div>
    </main>
  )
}

export default function App() {
  const arc = useArc()
  const {
    confirmReset, dismissInstallHint, entriesBroken, goTo, hasData, installEvent, justUpdated,
    runInstall, setJustUpdated, setup, shareOpen, showInstallHint, view,
  } = arc
  const hint = showInstallHint && view === 'landing'

  return (
    <div className="min-h-[100dvh] bg-zinc-950">
      {entriesBroken && (
        <div role="alert" className="bg-red-500/10 border-b border-red-500/20 px-5 py-2.5 text-center text-[13px] text-red-200">
          This browser is blocking storage, so nothing you check here will be saved. Private windows and blocked cookies both cause this.
        </div>
      )}
      {justUpdated && (
        <div role="status" aria-live="polite" className="bg-zinc-900 border-b border-zinc-800 px-5 py-2 flex items-center justify-center gap-3 text-[13px] text-zinc-300">
          <span>Updated to v{import.meta.env.VITE_APP_VERSION}. Your data is untouched.</span>
          {view !== 'changelog' && <button onClick={() => { setJustUpdated(false); goTo('changelog') }} className="underline decoration-zinc-600 hover:text-white transition">See what changed</button>}
          <button onClick={() => setJustUpdated(false)} aria-label="Dismiss" className="w-8 h-8 grid place-items-center rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition"><X size={14} /></button>
        </div>
      )}

      <AppHeader arc={arc} />
      <MobileNav arc={arc} />

      <Suspense fallback={<div className="max-w-[1040px] mx-auto px-5 sm:px-6 py-12"><div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 animate-pulse h-48" /></div>}>
        {view === 'landing' && <Landing arc={arc} />}
        {view === 'templates' && <Templates arc={arc} />}
        {view === 'resources' && <Resources arc={arc} />}
        {view === 'about' && <About arc={arc} />}
        {view === 'install' && <Install arc={arc} />}
        {view === 'feedback' && <Feedback />}
        {view === 'workout' && <Workout arc={arc} />}
        {view === 'changelog' && <Changelog arc={arc} />}
        {(view === 'tracker' || view === 'dashboard') && !hasData && <NoPlan arc={arc} />}
        {view === 'tracker' && hasData && <Tracker arc={arc} />}
        {view === 'dashboard' && hasData && <Dashboard arc={arc} />}
      </Suspense>

      <Suspense fallback={null}>
        {setup && <OnboardingDialog arc={arc} />}
        {shareOpen && <ShareDialog arc={arc} />}
        {confirmReset && <ResetDialog arc={arc} />}
      </Suspense>

      <ScrollTop lift={hint ? '12rem' : view === 'workout' ? '6.5rem' : '1.25rem'} />

      {hint && (
        <div data-rise className="fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-[360px] z-20 rounded-2xl border border-zinc-800 bg-zinc-900/95 backdrop-blur p-4 shadow-xl" style={{ bottom: 'calc(1.25rem + var(--tabbar) + env(safe-area-inset-bottom))' }}>
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 shrink-0 rounded-full bg-zinc-800 border border-zinc-700 grid place-items-center text-zinc-300"><Smartphone size={15} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-white">Keep it on your home screen</div>
              <div className="mt-0.5 text-[12px] leading-5 text-zinc-500">Works offline, still no account.</div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={runInstall} className={buttonClass('primary', 'sm')}>{installEvent ? 'Install' : 'Show me how'}</button>
                <button onClick={dismissInstallHint} className={buttonClass('ghost', 'sm')}>Not now</button>
              </div>
            </div>
            <button onClick={dismissInstallHint} aria-label="Dismiss" className="w-11 h-11 shrink-0 grid place-items-center rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition"><X size={14} /></button>
          </div>
        </div>
      )}

      <AppFooter arc={arc} />
      <BottomNav arc={arc} />
    </div>
  )
}
