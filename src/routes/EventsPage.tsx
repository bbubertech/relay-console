import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { eventsQuery, sourcesQuery, statsQuery } from '@/api/queries'
import { useConnection } from '@/app/connection-context'
import { EventDrawer } from '@/events/EventDrawer'
import { EventsTable } from '@/events/EventsTable'
import { Button } from '@/ui/Button'
import { QueryState } from '@/ui/QueryState'
import { Select } from '@/ui/Select'

const route = getRouteApi('/events')

// The relay has no list of event types, so offer the ones each source is known to send.
const KNOWN_TYPES = [
  'invoice.paid',
  'invoice.created',
  'invoice.voided',
  'subscription.renewed',
  'order.placed',
  'order.shipped',
  'order.refunded',
  'cart.abandoned',
  'user.created',
  'user.deleted',
]

export function EventsPage() {
  const connection = useConnection()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const sources = useQuery(sourcesQuery(connection))
  const { data: stats } = useQuery(statsQuery(connection))
  const query = useInfiniteQuery(
    eventsQuery(connection, { source: search.source, type: search.type }),
  )

  const sourceName = (id: string) => sources.data?.find((s) => s.id === id)?.name ?? '…'
  const setFilter = (patch: { source?: string; type?: string }) =>
    void navigate({ search: (s) => ({ ...s, ...patch, event: undefined }), replace: true })
  const total =
    stats?.sources.find((s) => s.id === search.source)?.received ?? stats?.totals.received

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Events</h1>
          <p className="text-ink-2">
            Every webhook the relay accepted, newest first.
            {total !== undefined &&
              !search.type &&
              ` ${total.toLocaleString('en-US')} in the last 24 hours.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Select
            label="Source"
            anyLabel="All sources"
            value={search.source}
            onChange={(source) => setFilter({ source })}
            options={(sources.data ?? []).map((s) => ({ id: s.id, label: s.name }))}
          />
          <Select
            label="Type"
            anyLabel="All types"
            value={search.type}
            onChange={(type) => setFilter({ type })}
            options={KNOWN_TYPES.map((t) => ({ id: t, label: t }))}
          />
        </div>
      </div>

      <QueryState query={query} what="events">
        {(data) => {
          const events = data.pages.flatMap((p) => p.data)
          return events.length === 0 ? (
            <div className="rounded-sheet border border-dashed border-line-strong p-8 text-center">
              <p className="font-medium">No events match these filters.</p>
              <button
                type="button"
                onClick={() => setFilter({ source: undefined, type: undefined })}
                className="mt-2 text-sm text-route underline-offset-4 hover:underline"
              >
                Show all events
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="overflow-x-auto rounded-sheet border border-line bg-sheet">
                <EventsTable events={events} sourceName={sourceName} />
              </div>
              <div className="flex items-center justify-between gap-4 text-sm text-muted">
                <span>{events.length.toLocaleString('en-US')} shown</span>
                {query.hasNextPage ? (
                  <Button
                    onClick={() => void query.fetchNextPage()}
                    disabled={query.isFetchingNextPage}
                  >
                    {query.isFetchingNextPage ? 'Loading…' : 'Load older events'}
                  </Button>
                ) : (
                  <span>That is everything.</span>
                )}
              </div>
            </div>
          )
        }}
      </QueryState>

      <EventDrawer
        id={search.event}
        onClose={() => void navigate({ search: (s) => ({ ...s, event: undefined }) })}
      />
    </div>
  )
}
