import { useEffect, useRef, type MouseEvent } from 'react'

/**
 * What every modal here needs: focus moves in and is trapped, Escape and a click
 * on the backdrop close it, the page behind stops scrolling, and focus goes back
 * to where it was. Spread `overlay` on the backdrop element.
 */
export function useDialog(onClose: () => void, label: string) {
  const ref = useRef<HTMLDivElement>(null)
  const pressed = useRef(false)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const restoreTo = document.activeElement as HTMLElement | null
    const focusables = () => Array.from(
      ref.current?.querySelectorAll<HTMLElement>('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
    ).filter(el => !(el as HTMLButtonElement).disabled && el.offsetParent !== null)
    const raf = requestAnimationFrame(() => focusables()[0]?.focus())
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab') return
      const items = focusables()
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      else if (!ref.current?.contains(document.activeElement)) { e.preventDefault(); first.focus() }
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      restoreTo?.focus?.()
    }
  }, [])

  return {
    ref,
    role: 'dialog' as const,
    'aria-modal': true as const,
    'aria-label': label,
    onMouseDown: (e: MouseEvent<HTMLElement>) => { pressed.current = e.target === e.currentTarget },
    onClick: (e: MouseEvent<HTMLElement>) => { if (e.target === e.currentTarget && pressed.current) close.current() },
  }
}
