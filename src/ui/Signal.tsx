import { cx } from './cx'

export type Outcome = 'ok' | 'warn' | 'fail' | 'idle'

const tone: Record<Outcome, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  fail: 'bg-fail',
  idle: 'bg-line-strong',
}

const words: Record<Outcome, string> = {
  ok: 'Delivering',
  warn: 'Retrying',
  fail: 'Failing',
  idle: 'Quiet',
}

/**
 * A signal lamp: colour plus a word, never colour alone. The word can be hidden
 * visually where a column header already says what the lamp means.
 */
export function Signal({
  outcome,
  label = words[outcome],
  hideLabel = false,
}: {
  outcome: Outcome
  label?: string
  hideLabel?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-2">
      <span
        aria-hidden
        className={cx(
          'size-2 rounded-full ring-4',
          tone[outcome],
          outcome === 'ok' && 'ring-ok-soft',
          outcome === 'warn' && 'ring-warn-soft',
          outcome === 'fail' && 'ring-fail-soft',
          outcome === 'idle' && 'ring-transparent',
        )}
      />
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
    </span>
  )
}
