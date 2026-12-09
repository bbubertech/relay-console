import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'quiet' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-sheet hover:bg-ink-2',
  quiet: 'border border-line bg-sheet text-ink hover:border-line-strong',
  danger: 'bg-fail text-sheet hover:brightness-95',
}

export function Button({
  variant = 'quiet',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 rounded-control px-3.5 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
