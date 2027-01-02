import { useEffect, useRef, useState } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import type { Arc } from '@/hooks/useArc'
import { Disclosure } from '@/components/app/Disclosure'
import { IconChip, buttonClass } from '@/components/app/Surface'
import { isSafari } from '@/lib/browser'
import { dataBytes, formatBytes } from '@/lib/storage'

/** What the browser says the whole site is using: the offline copy of the app plus the data. */
function useSiteUsage(): number | null {
  const [usage, setUsage] = useState<number | null>(null)
  useEffect(() => {
    let live = true
    navigator.storage?.estimate?.().then(e => { if (live && typeof e.usage === 'number') setUsage(e.usage) }).catch(() => {})
    return () => { live = false }
  }, [])
  return usage
}

/**
 * Where somebody sees how little is stored, takes a copy, puts one back, or
 * clears everything. The sizes are read from the browser, not estimated.
 */
export function DataCard({ arc }: { arc: Arc }) {
  const { buildPrompt, entries, exportCSV, exportJSON, goTo, hasData, importBackup, installed, setConfirmReset } = arc
  const [promptOpen, setPromptOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [pending, setPending] = useState<File | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const site = useSiteUsage()
  // Read after the write that follows a check, so the figure is what is on disk now.
  const [bytes, setBytes] = useState(dataBytes)
  useEffect(() => { setBytes(dataBytes()) }, [entries])
  const days = Object.keys(entries).length
  const prompt = promptOpen ? buildPrompt() : ''

  function copyPrompt() {
    navigator.clipboard?.writeText(buildPrompt()).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }).catch(() => {})
  }
  async function confirmImport() {
    if (!pending) return
    setImportError(await importBackup(pending))
    setPending(null)
  }

  return (
    <section aria-labelledby="data-title" className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <IconChip icon={Database} size={36} />
        <div className="min-w-0">
          <h2 id="data-title" className="text-[15px] font-semibold text-white">Your data</h2>
          <p className="text-[11px] font-mono text-zinc-500">Stored in this browser only. Nothing is uploaded.</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <dt className="text-[11px] font-mono text-zinc-500">Your data</dt>
          <dd className="mt-0.5 text-[17px] font-bold text-white tabular-nums">{formatBytes(bytes)}</dd>
          <dd className="text-[11px] text-zinc-500">{days} {days === 1 ? 'day' : 'days'} logged</dd>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <dt className="text-[11px] font-mono text-zinc-500">App and data</dt>
          <dd className="mt-0.5 text-[17px] font-bold text-white tabular-nums">{site === null ? 'n/a' : formatBytes(site)}</dd>
          <dd className="text-[11px] text-zinc-500">{site === null ? 'This browser does not report it' : 'Offline copy included'}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <dt className="text-[11px] font-mono text-zinc-500">A full year</dt>
          <dd className="mt-0.5 text-[17px] font-bold text-white">About 1 KB</dd>
          <dd className="text-[11px] text-zinc-500">Five habits, checked every day</dd>
        </div>
      </dl>

      {!installed && isSafari() && (
        <div role="note" className="mt-3 rounded-xl border border-zinc-700 bg-zinc-950 p-3 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 basis-[220px] text-[13px] leading-5 text-zinc-300">Safari can clear what a site saved after seven days without a visit. The installed app keeps it.</p>
          <button onClick={() => goTo('install')} className={buttonClass('secondary', 'sm')}>Install the app</button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {hasData && <button onClick={exportJSON} className={buttonClass('secondary', 'sm')}><Download size={14} /> Backup (JSON)</button>}
        {hasData && <button onClick={exportCSV} className={buttonClass('secondary', 'sm')}><Download size={14} /> Spreadsheet (CSV)</button>}
        <button onClick={() => fileInput.current?.click()} className={buttonClass('ghost', 'sm')}><Upload size={14} /> Import a backup</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={e => { setImportError(null); setPending(e.target.files?.[0] ?? null); e.target.value = '' }}
        />
      </div>
      {pending && (
        <div role="alertdialog" aria-label="Replace your data" className="mt-3 rounded-xl border border-zinc-700 bg-zinc-950 p-3 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 basis-[220px] text-[13px] leading-5 text-zinc-300">Import <span className="font-mono text-zinc-400">{pending.name}</span>? It replaces what is saved in this browser now.</p>
          <button onClick={() => setPending(null)} className={buttonClass('ghost', 'sm')}>Cancel</button>
          <button onClick={() => { void confirmImport() }} className={buttonClass('primary', 'sm')}>Replace and import</button>
        </div>
      )}
      {importError && <p role="alert" className="mt-3 text-[13px] text-red-300">{importError}</p>}

      {hasData && (
        <Disclosure open={promptOpen} onToggle={() => setPromptOpen(v => !v)} title={<span className="text-[13px] font-medium text-zinc-300">Ask an AI about your data</span>} className="mt-3 border-t border-zinc-800 pt-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 overflow-auto max-h-56"><pre className="text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap break-words font-mono">{prompt}</pre></div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button onClick={copyPrompt} className={buttonClass('primary', 'sm')}>{copied ? 'Copied' : 'Copy prompt'}</button>
            <span className="text-xs text-zinc-500">Paste it into any assistant. Nothing sends itself.</span>
          </div>
        </Disclosure>
      )}

      <div className="mt-3 border-t border-zinc-800 pt-3 flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 basis-[220px] text-[13px] leading-5 text-zinc-500">Start over. Deletes everything saved here after you confirm.</p>
        <button onClick={() => setConfirmReset(true)} className={buttonClass('danger', 'sm')}>Reset everything</button>
      </div>
    </section>
  )
}
