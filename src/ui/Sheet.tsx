import type { ReactNode } from 'react'
import { cx } from './cx'

/** A white sheet on the ground. Titles are optional: many sheets are self-explanatory. */
export function Sheet({
  title,
  action,
  children,
  className,
  flush = false,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  flush?: boolean
}) {
  return (
    <section
      className={cx('rounded-sheet border border-line bg-sheet', className)}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      {(title || action) && (
        <header className="flex items-baseline justify-between gap-4 px-5 pt-4 pb-3">
          {title && <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>}
          {action}
        </header>
      )}
      <div className={flush ? undefined : 'px-5 pb-5'}>{children}</div>
    </section>
  )
}
