import type { MouseEvent, ReactNode } from 'react'
import { PATHS } from '@/lib/routes'
import type { View } from '@/lib/types'

/**
 * A real link for in-app navigation. It has an href, so search engines and
 * "open in new tab" both work, and a plain click is handled without a page load.
 */
export function NavLink({ to, go, className, children, ...rest }: {
  to: View
  go: (view: View) => void
  className?: string
  children?: ReactNode
  'aria-current'?: 'page'
  'aria-label'?: string
}) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    go(to)
  }
  return <a href={PATHS[to]} onClick={onClick} className={className} {...rest}>{children}</a>
}
