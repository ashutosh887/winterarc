import { ArrowRight, Check, Dumbbell } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { useWorkout } from '@/hooks/useWorkout'

/** The tracker's pointer to the workout page: what is next, or that today's session is in. */
export function WorkoutNext({ arc }: { arc: Arc }) {
  const { goTo, today } = arc
  const w = useWorkout(arc)
  const doneToday = w.days.find(d => w.progress.done[d.id] === today)
  const next = w.nextDay
  const number = (id: string) => w.days.findIndex(d => d.id === id) + 1

  const title = !w.started
    ? 'Add a workout plan'
    : doneToday
      ? `Day ${number(doneToday.id)} done today`
      : next
        ? `Day ${number(next.id)}, ${next.title.trim() || 'untitled session'}`
        : 'Rotation complete'
  const sub = !w.started
    ? 'Three plans. A finished session ticks your gym habit.'
    : doneToday
      ? doneToday.title
      : next
        ? `Next session, cycle ${w.progress.cycle}`
        : `Cycle ${w.progress.cycle} is finished. Start the next one.`

  return (
    <button
      onClick={() => goTo('workout')}
      className="mt-4 w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-4 flex items-center gap-3 text-left hover:border-zinc-700 transition"
    >
      <span className={`w-10 h-10 shrink-0 rounded-full grid place-items-center border ${doneToday ? 'bg-white border-white text-zinc-900' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`}>
        {doneToday ? <Check size={16} /> : <Dumbbell size={16} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-mono tracking-widest text-zinc-500">Workout</span>
        <span className="block text-[15px] font-semibold text-white truncate">{title}</span>
        <span className="block text-[12px] text-zinc-500 truncate">{sub}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-zinc-500" />
    </button>
  )
}
