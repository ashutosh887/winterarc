import { ArrowRight, Lock, Snowflake } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Card, CardText, CardTitle, Page, PageHeading, Section, buttonClass } from '@/components/app/Surface'
import { NavLink } from '@/components/app/NavLink'
import { daysBetween } from '@/lib/date'
import { site } from '@/config'

export function About({ arc }: { arc: Arc }) {
  const { goTo, hasData, longDate, plan, season, startOnboarding, today, winter, winterArc, winterOpens } = arc

  const status = season === 'live'
    ? { tag: 'Running now', line: `Day ${daysBetween(winterArc.start, today)} of ${daysBetween(winterArc.start, winterArc.end)}. It ends ${longDate(winterArc.end)}.` }
    : season === 'warmup'
      ? { tag: 'Warm-up is open', line: `The arc starts ${longDate(winterArc.start)}. Start a warm-up today and the tracker rolls you into it with the same habits.` }
      : { tag: 'Out of season', line: `Winter arc mode opens ${longDate(winterOpens)}, 45 days before October 1. Until then, a year plan already has it inside.` }
  const mine = winter
    ? `You are in it. Your plan counts ${winter.stats.perfect} perfect ${winter.stats.perfect === 1 ? 'day' : 'days'} in this winter arc so far.`
    : hasData && plan === 'year'
      ? 'Your year plan includes it. When October 1 arrives the tracker starts counting it on its own.'
      : null

  const sections = [
    {
      id: 'october',
      title: 'Why the end of the year',
      body: 'Nobody is watching in October. There is no new year energy to borrow and nobody to perform for, so the only thing keeping you going is the habit itself. That is the whole test. If you can hold it through the worst stretch, January is a formality.',
    },
    {
      id: 'window',
      title: 'Why a fixed window',
      body: 'An open ended habit has no finish line, so there is never a day you can point at. A fixed window gives you a start, an end, and a grid that fills in between. You either did it or you did not, and the grid remembers either way.',
    },
    {
      id: 'season',
      title: 'Why it only opens in season',
      body: `October 1 to December 31 is what people mean by a winter arc, so those are the dates and they do not move. ${site.name} lets you start one from mid August, as a warm-up, until the end of December. Outside that window the same habits run on a year plan or on dates of your own.`,
    },
    {
      id: 'insurance',
      title: 'Why no streak insurance',
      body: 'Most trackers let you freeze a streak or repair a day. That turns the number into a score you protect rather than a record of what happened. Here a missed day stays red. You can backfill a day you forgot to log, because that is a record-keeping gap rather than a missed habit, and future days stay locked so nobody can pre-tick their way to a streak.',
    },
    {
      id: 'year',
      title: 'How it fits inside a year',
      body: `${site.name} tracks all twelve months. If you are on a year plan, nothing changes on October 1 except that the app starts a second tally: the same checks, counted from October 1, with their own streak and hit rate. Your year streak carries straight through.`,
      extra: 'If you only want the winter arc, pick it in setup while it is in season. Start before October and you get a warm-up first. Warm-up days are kept in your data and in every export, but they do not count toward the arc, so a rough first week of learning the tool does not sit in your record as a failed arc.',
    },
  ]

  const rules = [
    'Pick fewer habits than you think you can hold. Three you never miss beats eight you miss half of.',
    'Make every habit answerable with yes or no. "Eat better" is not a habit, "no sugar" is.',
    'Commit to the floor. The gym habit is showing up, and the good session is a bonus.',
    'Missing one day is noise. Missing two in a row is the thing that ends arcs.',
  ]

  return (
    <Page>
      <PageHeading
        icon={Snowflake}
        eyebrow="Winter arc"
        title="What a winter arc actually is"
        subtitle="October 1 to December 31. The stretch of the year most people write off: work is grinding, the weather is bad, and the plan quietly becomes January. The idea is to use that window instead of waiting it out."
      />

      <Section>
        <Card className="grid sm:grid-cols-[auto_1fr] gap-x-5 gap-y-3 items-center">
          <span className="w-11 h-11 rounded-full border border-zinc-700 bg-zinc-800 grid place-items-center text-win">{season === 'closed' ? <Lock size={18} /> : <Snowflake size={18} />}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>This season</CardTitle>
              <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] font-mono text-zinc-300">{status.tag}</span>
            </div>
            <p className="mt-1 text-[14px] leading-6 text-zinc-400">{status.line}{mine ? ` ${mine}` : ''}</p>
          </div>
        </Card>
      </Section>

      <Section>
        <h2 className="text-[11px] font-mono tracking-widest text-zinc-500">The reasoning</h2>
        <div className="mt-3 grid sm:grid-cols-2 gap-3">
          {sections.map(s => (
            <Card key={s.id} className={s.extra ? 'sm:col-span-2' : undefined}>
              <CardTitle>{s.title}</CardTitle>
              {s.extra
                ? (
                  <div className="mt-2 grid sm:grid-cols-2 gap-x-8 gap-y-3">
                    <p className="text-[14px] leading-6 text-zinc-400">{s.body}</p>
                    <p className="text-[14px] leading-6 text-zinc-400">{s.extra}</p>
                  </div>
                )
                : <CardText>{s.body}</CardText>}
            </Card>
          ))}
        </div>
      </Section>

      <Section>
        <Card>
          <CardTitle>How to not waste it</CardTitle>
          <ul className="mt-3 grid sm:grid-cols-2 gap-x-8 gap-y-3">
            {rules.map((r, i) => (
              <li key={r} className="flex gap-3 text-[14px] leading-6 text-zinc-400">
                <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 grid place-items-center text-[11px] font-mono text-zinc-400 tabular-nums">{i + 1}</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>

      <Section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:max-w-[440px]">
        {hasData
          ? <button onClick={() => goTo('tracker')} className={buttonClass('primary', 'lg')}>Open today <ArrowRight size={14} /></button>
          : <button onClick={() => startOnboarding()} className={buttonClass('primary', 'lg')}>{season === 'closed' ? 'Start a year plan' : 'Start your winter arc'} <ArrowRight size={14} /></button>}
        <NavLink to="templates" go={goTo} className={buttonClass('ghost', 'lg')}>See templates</NavLink>
      </Section>
    </Page>
  )
}
