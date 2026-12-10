import { useQuery } from '@tanstack/react-query'
import { eventQuery } from '@/api/queries'
import type { EventDetail } from '@/api/schemas'
import { useConnection } from '@/app/connection-context'
import { clock, fullDate } from '@/app/format-time'
import { cx } from '@/ui/cx'
import { Drawer } from '@/ui/Drawer'
import { JsonView } from '@/ui/JsonView'
import { QueryState } from '@/ui/QueryState'
import { Signal, type Outcome } from '@/ui/Signal'

const outcome: Record<EventDetail['deliveries'][number]['status'], Outcome> = {
  succeeded: 'ok',
  retrying: 'warn',
  pending: 'idle',
  dead: 'fail',
}

const dot: Record<EventDetail['deliveries'][number]['status'], string> = {
  succeeded: 'bg-ok',
  retrying: 'bg-warn',
  pending: 'bg-line-strong',
  dead: 'bg-fail',
}

const wording = (d: EventDetail['deliveries'][number]) =>
  d.status === 'succeeded'
    ? `Delivered${d.attempts > 1 ? ` on attempt ${d.attempts}` : ''}`
    : d.status === 'dead'
      ? `Gave up after ${d.attempts} attempts`
      : d.status === 'retrying'
        ? `Retrying, attempt ${d.attempts}`
        : 'Waiting for its first attempt'

export function EventDrawer({ id, onClose }: { id: string | undefined; onClose: () => void }) {
  return (
    <Drawer isOpen={!!id} onClose={onClose} title={id ? <EventTitle id={id} /> : null}>
      {id && <EventBody id={id} />}
    </Drawer>
  )
}

function EventTitle({ id }: { id: string }) {
  const { data } = useQuery(eventQuery(useConnection(), id))
  return data ? data.type : 'Event'
}

function EventBody({ id }: { id: string }) {
  const query = useQuery(eventQuery(useConnection(), id))
  return (
    <QueryState query={query} what="this event">
      {(event) => (
        <div className="flex flex-col gap-8">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted">Received</dt>
            <dd>
              <time dateTime={event.receivedAt.toISOString()}>{fullDate(event.receivedAt)}</time>
            </dd>
            <dt className="text-muted">Sender id</dt>
            <dd className="font-mono text-[13px]">{event.externalId}</dd>
            {Object.entries(event.headers).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="truncate">{v}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="deliveries-heading" className="flex flex-col gap-3">
            <h3 id="deliveries-heading" className="font-display text-lg font-semibold">
              Deliveries
            </h3>
            {event.deliveries.length === 0 ? (
              <p className="text-ink-2">No destination wanted this event type.</p>
            ) : (
              <ol className="relative flex flex-col gap-4 border-l border-line pl-5">
                {event.deliveries.map((d) => (
                  <li key={d.id} className="relative">
                    <span
                      aria-hidden
                      className={cx(
                        'absolute top-2 -left-[23.5px] size-2 rounded-full ring-4 ring-sheet',
                        dot[d.status],
                      )}
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className="font-medium">{d.destination}</span>
                      <Signal outcome={outcome[d.status]} label={wording(d)} />
                    </div>
                    <p className="text-sm text-muted">
                      {d.deliveredAt
                        ? `${clock(d.deliveredAt)}, ${Math.max(0, d.deliveredAt.getTime() - event.receivedAt.getTime())} ms after it arrived`
                        : `Last change ${clock(d.updatedAt)}`}
                      {d.lastStatusCode ? `, HTTP ${d.lastStatusCode}` : ''}
                    </p>
                    {d.lastError && (
                      <p className="mt-1 font-mono text-xs leading-relaxed text-fail">
                        {d.lastError}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-labelledby="payload-heading" className="flex flex-col gap-3">
            <h3 id="payload-heading" className="font-display text-lg font-semibold">
              Payload
            </h3>
            <JsonView value={event.payload} />
          </section>
        </div>
      )}
    </QueryState>
  )
}
