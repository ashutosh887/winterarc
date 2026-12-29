import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import ErrorBoundary from './ErrorBoundary'
import { initClarity } from './clarity'
import { migrateStorage } from './lib/storage'

if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker
  const hadController = !!sw.controller
  let waiting = false
  let reloading = false

  // A reload in the middle of the setup dialog or a half-typed field would throw that work away.
  const busy = () => {
    const el = document.activeElement
    return !!document.querySelector('[role="dialog"]') || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
  }
  const apply = () => {
    if (!waiting || reloading || (busy() && document.visibilityState === 'visible')) return
    reloading = true
    try { sessionStorage.setItem('wa_updated', '1') } catch {}
    window.location.reload()
  }
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return
    waiting = true
    apply()
  })

  // The browser only looks for a new build when a page loads. A tab or an installed
  // app left open never loads again, so look when it comes back and now and then.
  let checked = Date.now()
  const check = () => {
    if (document.visibilityState !== 'visible' || Date.now() - checked < 60_000) return
    checked = Date.now()
    sw.getRegistration().then(reg => reg?.update()).catch(() => {})
  }
  document.addEventListener('visibilitychange', () => { apply(); check() })
  window.addEventListener('focus', check)
  window.addEventListener('online', check)
  window.setInterval(check, 30 * 60_000)
  window.setInterval(apply, 3_000)
}

migrateStorage()
initClarity()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
