import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useRetryDeliveries } from '@/api/mutations'
import { deliveriesQuery, destinationsQuery } from '@/api/queries'
import type { Delivery, DeliveryStatus } from '@/api/schemas'
import { useConnection } from '@/app/connection-context'
import { plural, timeAgo } from '@/app/format'
import { Button } from '@/ui/Button'
import { cx } from '@/ui/cx'
import { QueryState } from '@/ui/QueryState'
import { Select } from '@/ui/Select'
import { Signal } from '@/ui/Signal'

const route = getRouteApi('/deliveries')

const TABS: { status: DeliveryStatus; label: string; empty: string }[] = [
  { status: 'dead', label: 'Gave up', empty: 'No delivery has given up. Nothing to retry.' },
  { status: 'retrying', label: 'Retrying', empty: 'Nothing is waiting for another attempt.' },
  { status: 'pending', label: 'Queued', empty: 'The queue is empty.' },
  { status: 'succeeded', label: 'Delivered', empty: 'Nothing has been delivered yet.' },
]

export function DeliveriesPage() {
  const connection = useConnection()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const destinations = useQuery(destinationsQuery(connection))
  const query = useQuery(deliveriesQuery(connection, search))
  const retry = useRetryDeliveries()
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const nameOf = useMemo(() => {
    const names = new Map(destinations.data?.map((d) => [d.id, d.name]))
    return (id: string) => names.get(id) ?? '…'
  }, [destinations.data])

  const retryable = (d: Delivery) => d.status === 'dead' || d.status === 'retrying'
  const tab = TABS.find((t) => t.status === search.status)!

  async function runRetry(ids: string[]) {
    setSelected(new Set())
    const { queued, failed } = await retry.mutateAsync(ids)
    if (failed.length === 0)
      toast.success(`${plural(queued, 'delivery', 'deliveries')} queued for another attempt.`)
    else
      toast.error(
        `${plural(queued, 'delivery', 'deliveries')} queued; ${failed.length} could not be retried.`,
      )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Deliveries</h1>
          <p className="text-ink-2">
            Every attempt to pass an event on. Retry the ones that gave up once the destination is
            back.
          </p>
        </div>
        <Select
          label="Destination"
          anyLabel="All destinations"
          value={search.destination}
          onChange={(destination) => {
            setSelected(new Set())
            void navigate({ search: (s) => ({ ...s, destination }), replace: true })
          }}
          options={(destinations.data ?? []).map((d) => ({ id: d.id, label: d.name }))}
        />
      </div>

      <nav
        aria-label="Delivery status"
        className="flex gap-1 self-start rounded-control border border-line bg-sheet p-1"
      >
        {TABS.map((t) => (
          <Link
            key={t.status}
            from="/deliveries"
            search={(s) => ({ ...s, status: t.status })}
            onClick={() => setSelected(new Set())}
            className={cx(
              'rounded-[6px] px-3 py-1.5 text-sm transition-colors',
              t.status === search.status ? 'bg-ink text-sheet' : 'text-ink-2 hover:bg-ground',
            )}
            aria-current={t.status === search.status ? 'page' : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <QueryState query={query} what="deliveries">
        {(rows) => {
          if (rows.length === 0) {
            return (
              <p className="rounded-sheet border border-dashed border-line-strong p-8 text-center text-ink-2">
                {tab.empty}
              </p>
            )
          }
          const canSelect = rows.some(retryable)
          const selectable = rows.filter(retryable)
          const allSelected = selectable.length > 0 && selectable.every((d) => selected.has(d.id))
          const toggle = (id: string) =>
            setSelected((s) => {
              const next = new Set(s)
              if (next.has(id)) next.delete(id)
              else next.add(id)
              return next
            })

          return (
            <div className="flex flex-col gap-3">
              {canSelect && (
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted" aria-live="polite">
                    {selected.size
                      ? `${plural(selected.size, 'delivery', 'deliveries')} selected`
                      : `${plural(rows.length, 'delivery', 'deliveries')}`}
                  </p>
                  <div className="flex gap-2">
                    {selected.size > 0 && (
                      <Button
                        variant="primary"
                        onClick={() => void runRetry([...selected])}
                        disabled={retry.isPending}
                      >
                        Retry {plural(selected.size, 'delivery', 'deliveries')}
                      </Button>
                    )}
                    {selected.size === 0 && (
                      <Button
                        onClick={() => void runRetry(selectable.map((d) => d.id))}
                        disabled={retry.isPending}
                      >
                        Retry all {selectable.length}
                      </Button>
                    )}
                  </div>
                </div>
              )}
              <div className="overflow-x-auto rounded-sheet border border-line bg-sheet">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-muted">
                      {canSelect && (
                        <th scope="col" className="w-10 py-2.5 pl-5">
                          <input
                            type="checkbox"
                            aria-label="Select all"
                            className="size-4 accent-ink"
                            checked={allSelected}
                            ref={(el) => {
                              if (el) el.indeterminate = selected.size > 0 && !allSelected
                            }}
                            onChange={() =>
                              setSelected(
                                allSelected ? new Set() : new Set(selectable.map((d) => d.id)),
                              )
                            }
                          />
                        </th>
                      )}
                      <th scope="col" className="px-5 py-2.5 font-medium">
                        Destination
                      </th>
                      <th scope="col" className="px-5 py-2.5 font-medium">
                        Outcome
                      </th>
                      <th scope="col" className="px-5 py-2.5 font-medium">
                        Last error
                      </th>
                      <th scope="col" className="px-5 py-2.5 text-right font-medium">
                        Updated
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((d) => (
                      <tr
                        key={d.id}
                        className={cx(
                          'border-b border-line/70 last:border-0',
                          selected.has(d.id) && 'bg-route-soft/40',
                        )}
                      >
                        {canSelect && (
                          <td className="py-3 pl-5">
                            {retryable(d) && (
                              <input
                                type="checkbox"
                                aria-label={`Select delivery to ${nameOf(d.destinationId)}`}
                                className="size-4 accent-ink"
                                checked={selected.has(d.id)}
                                onChange={() => toggle(d.id)}
                              />
                            )}
                          </td>
                        )}
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="font-medium">{nameOf(d.destinationId)}</span>
                          <Link
                            to="/events"
                            search={{ event: d.eventId }}
                            className="ml-3 text-sm text-muted underline-offset-4 hover:text-route hover:underline"
                          >
                            event
                          </Link>
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <Signal
                            outcome={
                              d.status === 'succeeded'
                                ? 'ok'
                                : d.status === 'dead'
                                  ? 'fail'
                                  : d.status === 'retrying'
                                    ? 'warn'
                                    : 'idle'
                            }
                            label={
                              d.status === 'succeeded'
                                ? `HTTP ${d.lastStatusCode ?? 200}`
                                : d.status === 'dead'
                                  ? `Gave up after ${d.attempts} tries`
                                  : d.status === 'retrying'
                                    ? `Attempt ${d.attempts}`
                                    : 'Queued'
                            }
                          />
                        </td>
                        <td className="max-w-md px-5 py-3">
                          <span
                            className="line-clamp-1 font-mono text-xs text-ink-2"
                            title={d.lastError ?? undefined}
                          >
                            {d.lastError ?? '—'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap text-muted">
                          {timeAgo(d.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
