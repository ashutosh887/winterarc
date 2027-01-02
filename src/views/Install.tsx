import { ArrowRight, Check, Compass, Copy, RotateCw, Smartphone } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Card, CardNote, CardText, CardTitle, PROSE, Page, PageHeading, Section, buttonClass } from '@/components/app/Surface'
import { site } from '@/config'
import { chromeLink, detectBrowser, safariLink, type Platform } from '@/lib/browser'

const PLATFORMS: { id: Platform; title: string; note: string; steps: string[] }[] = [
  {
    id: 'ios',
    title: 'iPhone and iPad',
    note: 'Use Safari. A browser inside another app, such as Instagram, cannot install it.',
    steps: ['Open the site in Safari', 'Tap the Share button in the toolbar', 'Scroll down and tap Add to Home Screen', 'Tap Add'],
  },
  {
    id: 'android',
    title: 'Android',
    note: 'Chrome, Edge, Samsung Internet and Brave all work.',
    steps: ['Open the site in Chrome', 'Tap the three dot menu', 'Tap Install app or Add to home screen', 'Confirm'],
  },
  {
    id: 'desktop',
    title: 'Desktop',
    note: 'Chrome, Edge and Brave. Safari on Mac uses Add to Dock.',
    steps: ['Open the site', 'Click the install icon at the right of the address bar', 'Click Install'],
  },
]

export function Install({ arc }: { arc: Arc }) {
  const { copied, copyLink, goTo, hasData, installEvent, installed, installOutcome, runInstall } = arc
  const browser = detectBrowser()
  const { platform } = browser
  const declined = installOutcome === 'dismissed' && !installEvent
  const here = `${site.domain}/install`
  // Where the page can be handed to a browser that is able to install it.
  const handoff = installEvent
    ? null
    : platform === 'ios' && !browser.safari
      ? { to: 'Safari', href: safariLink(here) }
      : platform === 'android' && browser.inApp
        ? { to: 'Chrome', href: chromeLink(here) }
        : null

  const status = installEvent
    ? 'Your browser can add it in one tap. Nothing you have already saved moves or changes.'
    : declined
      ? 'You closed the install prompt. Reload the page to bring it back, or follow the steps for your device.'
      : platform === 'ios'
        ? 'Safari installs from the Share menu, so there is no button for it here. Tap Share, then Add to Home Screen.'
        : 'Your browser has not offered an install prompt on this page. The steps below cover every browser that can do it.'

  function showSteps() {
    document.getElementById(`install-${platform}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
          <Page>
            <PageHeading
              icon={Smartphone}
              eyebrow="Install"
              title="Put it on your home screen"
              subtitle={`${site.name} installs like a native app. It opens full screen from your home screen and works offline.`}
            />

            {!handoff && (
              <Section className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
                <button onClick={() => goTo('landing')} className="font-mono text-[13px] text-white underline decoration-zinc-700 hover:decoration-zinc-400 px-2 h-11">{site.domain.replace('https://', '')}</button>
                <button onClick={() => copyLink()} className={buttonClass('ghost', 'sm', 'ml-auto')}>
                  {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy link</>}
                </button>
              </Section>
            )}

            <Section className={handoff ? undefined : 'mt-4'}>
              <Card>
              {installed ? (
                <>
                  <CardTitle className="flex items-center gap-2"><Check size={15} /> {site.name} is installed</CardTitle>
                  <CardText>Open it from your home screen or app list. Your plan is already in there.</CardText>
                </>
              ) : handoff ? (
                <>
                  <CardTitle>Open this page in {handoff.to}</CardTitle>
                  <CardText className={PROSE}>
                    {browser.inApp
                      ? `You are inside ${browser.name}, which cannot add an app to your home screen. ${handoff.to} can.`
                      : `You are in ${browser.name}. On an iPhone or iPad, Safari is the browser that adds an app to the home screen.`}
                    {hasData && ` Your plan stays in this browser. Export a backup from the Today page first if you want it in ${handoff.to}.`}
                  </CardText>
                  <div className="mt-5 flex flex-col sm:flex-row gap-2">
                    <a href={handoff.href} className={buttonClass('primary', 'lg')}>
                      <Compass size={15} /> Open in {handoff.to}
                    </a>
                    <button onClick={() => copyLink(here)} className={buttonClass('ghost', 'lg')}>
                      {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy link</>}
                    </button>
                  </div>
                  <CardNote>
                    {handoff.to === 'Safari'
                      ? 'The button needs iOS 17 or later. If nothing happens, copy the link and paste it in Safari.'
                      : 'If nothing happens, copy the link and paste it in Chrome.'}
                  </CardNote>
                </>
              ) : (
                <>
                  <CardTitle>{installEvent ? 'Install it now' : platform === 'ios' ? 'Add it from the Share menu' : 'Add it yourself'}</CardTitle>
                  <CardText className={PROSE}>{status}</CardText>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {installEvent ? (
                      <button onClick={runInstall} className={buttonClass('primary', 'lg')}>
                        Install now <ArrowRight size={14} />
                      </button>
                    ) : (
                      <button onClick={showSteps} className={buttonClass('primary', 'lg')}>
                        Show me the steps <ArrowRight size={14} />
                      </button>
                    )}
                    {declined && (
                      <button onClick={() => window.location.reload()} className={buttonClass('ghost', 'sm')}>
                        <RotateCw size={13} /> Reload and try again
                      </button>
                    )}
                  </div>
                </>
              )}
              </Card>
            </Section>

            <Section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...PLATFORMS].sort((a, b) => Number(b.id === platform) - Number(a.id === platform)).map(p => (
                <div key={p.id} id={`install-${p.id}`} className={`rounded-2xl border bg-zinc-900 p-5 sm:p-6 flex flex-col scroll-mt-24 ${p.id === platform ? 'border-zinc-700' : 'border-zinc-800'}`}>
                  <div className="flex items-center gap-2">
                    <CardTitle>{p.title}</CardTitle>
                    {p.id === platform && <span className="ml-auto shrink-0 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-300">Your device</span>}
                  </div>
                  <CardText>{p.note}</CardText>
                  <ol className="mt-4 mb-auto space-y-3">
                    {p.steps.map((step, i) => (
                      <li key={step} className="flex gap-3 text-[14px] leading-6 text-zinc-300">
                        <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full border border-zinc-700 bg-zinc-950 grid place-items-center text-[11px] font-mono text-zinc-400 tabular-nums">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </Section>

            <Section>
              <Card>
              <CardTitle>What you should know on iOS</CardTitle>
              <ul className="mt-3 grid sm:grid-cols-2 gap-x-8 gap-y-3 text-[14px] leading-6 text-zinc-400 list-disc pl-5 marker:text-zinc-600">
                <li>Safari is the browser that adds a web app to the home screen. A browser inside another app cannot.</li>
                <li>Safari can clear what a site saved after seven days without a visit. The app on your home screen keeps its data.</li>
                <li>The installed app keeps its own storage, apart from Safari. Set up your plan there, or export a backup in the browser and import it in the app.</li>
                <li>Storage is capped lower than a native app. A whole year is about one kilobyte, so you will not hit it.</li>
                <li>Reminders need iOS 16.4 or later, and on an iPhone they only work once {site.name} is on your home screen. Set them on the Today page.</li>
              </ul>
              </Card>
            </Section>
          </Page>
  )
}
