import { useState } from 'react'
import { ImageDown, MessageCircle, MoreHorizontal, Share2, X } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { useDialog } from '@/hooks/useDialog'
import { buttonClass } from '@/components/app/Surface'

const BACKDROP = 'fixed inset-0 z-50 grid place-items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-zinc-950/80 backdrop-blur'
const PANEL = 'w-full max-w-[440px] rounded-2xl border border-zinc-800 bg-zinc-900 p-6'

export function ShareDialog({ arc }: { arc: Arc }) {
  const { runHeadline, setShareOpen, share, stats } = arc
  const dialog = useDialog(() => setShareOpen(false), 'Share your grid')
  return (
    <div {...dialog} className={BACKDROP}>
      <div className={PANEL}>
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-[22px] font-bold tracking-tight text-white">Post your grid</h2><p className="mt-1 text-sm text-zinc-400">{runHeadline}, {stats.rate}% hit rate, streak {stats.streak}.</p></div>
          <button onClick={() => setShareOpen(false)} aria-label="Close" className="w-11 h-11 -mt-2 -mr-2 shrink-0 grid place-items-center rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition"><X size={18} /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button onClick={() => share('x')} className={buttonClass('primary', 'md')}><Share2 size={15} /> X</button>
          <button onClick={() => share('whatsapp')} className={buttonClass('secondary', 'md')}><MessageCircle size={15} /> WhatsApp</button>
          <button onClick={() => share('png')} className={buttonClass('secondary', 'md')}><ImageDown size={15} /> PNG</button>
          <button onClick={() => share('native')} className={buttonClass('ghost', 'md')}><MoreHorizontal size={15} /> More</button>
        </div>
        <p className="mt-4 text-[13px] leading-6 text-zinc-400">X and WhatsApp take text only, so the card downloads for you to attach.</p>
      </div>
    </div>
  )
}

export function ResetDialog({ arc }: { arc: Arc }) {
  const { resetAll, setConfirmReset, settings } = arc
  const dialog = useDialog(() => setConfirmReset(false), 'Reset everything')
  const [backup, setBackup] = useState(true)
  const [resetting, setResetting] = useState(false)
  return (
    <div {...dialog} className={BACKDROP}>
      <div className={PANEL}>
        <h2 className="text-[22px] font-bold tracking-tight text-white">Reset everything</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-500">This removes your plan, every day you have logged, your past runs and your workout progress from this browser. Nothing else holds a copy.</p>
        {settings && (
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 cursor-pointer">
            <input type="checkbox" checked={backup} onChange={e => setBackup(e.target.checked)} className="mt-0.5 accent-white w-4 h-4" />
            <span className="text-[13px] leading-5 text-zinc-300">Export a backup first<span className="block text-zinc-500">Saves a file you can import again later.</span></span>
          </label>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmReset(false)} className={buttonClass('ghost', 'md')}>Keep it</button>
          <button disabled={resetting} onClick={() => { setResetting(true); resetAll(backup) }} className={buttonClass('danger', 'md')}>{resetting ? 'Resetting' : 'Reset everything'}</button>
        </div>
      </div>
    </div>
  )
}
