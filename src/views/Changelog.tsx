import { ArrowUpRight, History } from 'lucide-react'
import { Page, PageHeading, Section } from '@/components/app/Surface'
import { releases, site } from '@/config'

const DATE = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function Changelog() {
  const current = import.meta.env.VITE_APP_VERSION
  return (
    <Page>
      <PageHeading
        icon={History}
        eyebrow="Changelog"
        title="What changed, and when"
        subtitle={`Newest first. You are on version ${current}. Updates install themselves and never clear your data.`}
      />
      <Section className="border-t border-zinc-800">
        {releases.map(r => {
          const here = r.version === current
          return (
            <article key={r.version} className="grid lg:grid-cols-[220px_minmax(0,1fr)] gap-x-10 gap-y-4 py-8 sm:py-10 border-b border-zinc-800">
              <header className="lg:sticky lg:top-[calc(4.5rem+env(safe-area-inset-top))] self-start flex lg:block items-end justify-between gap-4">
                <div className={`text-[44px] sm:text-[56px] leading-none font-[800] tracking-[-0.02em] ${here ? 'text-white' : 'text-zinc-600'}`}>{r.version}</div>
                <div className="lg:mt-3 text-right lg:text-left">
                  <time dateTime={r.date} className="block text-[12px] font-mono text-zinc-500">{DATE.format(new Date(`${r.date}T00:00:00Z`))}</time>
                  {here ? <span className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-zinc-200"><span className="w-2 h-2 rounded-[2px] bg-white" /> Installed here</span> : null}
                </div>
              </header>
              <div className="min-w-0">
                <h2 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-white">{r.title}</h2>
                <p className="mt-1.5 text-[15px] leading-7 text-zinc-400 max-w-[620px]">{r.summary}</p>
                <div className="mt-6 space-y-6">
                  {r.sections.map(s => (
                    <section key={s.title}>
                      <h3 className="text-[12px] font-mono text-zinc-500">{s.title}</h3>
                      <ul className="mt-2.5 space-y-2.5 max-w-[620px]">
                        {s.items.map(item => (
                          <li key={item} className="flex gap-3 text-[14px] leading-6 text-zinc-300">
                            <span className="mt-[9px] w-1.5 h-1.5 shrink-0 rounded-[1px] bg-zinc-600" aria-hidden />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            </article>
          )
        })}
      </Section>
      <a href={site.support.github + '/releases'} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-1.5 min-h-11 text-[13px] text-zinc-400 hover:text-white transition">
        The same notes on GitHub releases <ArrowUpRight size={14} />
      </a>
    </Page>
  )
}
