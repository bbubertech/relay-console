import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '@/api/client'
import { Button } from './Button'

/**
 * Loading and error handling for one query, so every screen says the same useful
 * thing when the relay is slow or down instead of showing an empty table.
 */
export function QueryState<T>({
  query,
  what,
  children,
}: {
  query: UseQueryResult<T>
  what: string
  children: (data: T) => ReactNode
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>

  if (query.isError) {
    const err = query.error
    const reason =
      err instanceof ApiError && err.status === 0
        ? 'The relay is not answering.'
        : err instanceof ApiError && err.status === 401
          ? 'The relay no longer accepts this token. Disconnect and connect again.'
          : err instanceof ApiError
            ? `The relay answered ${err.status} (${err.code}).`
            : 'The relay sent something the console could not read.'
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-sheet border border-fail/30 bg-fail-soft/40 p-5"
      >
        <p className="font-medium">Could not load {what}.</p>
        <p className="text-sm text-ink-2">{reason}</p>
        <Button onClick={() => void query.refetch()}>Try again</Button>
      </div>
    )
  }

  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">Loading {what}</span>
      <div className="h-10 w-2/3 animate-pulse rounded-control bg-line/60" />
      <div className="h-48 animate-pulse rounded-sheet bg-line/40" />
    </div>
  )
}
