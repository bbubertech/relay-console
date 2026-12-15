import { lineColour } from '@/overview/service'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useDeleteDestination, useRotateSecret, useSetDestinationActive } from '@/api/mutations'
import { destinationsQuery, sourcesQuery } from '@/api/queries'
import type { Destination, Source } from '@/api/schemas'
import { useConnection } from '@/app/connection-context'
import { hostOf } from '@/app/format'
import { DestinationForm } from '@/routing/DestinationForm'
import { SecretNotice } from '@/routing/SecretNotice'
import { SourceForm } from '@/routing/SourceForm'
import { Button } from '@/ui/Button'
import { Drawer } from '@/ui/Drawer'
import { QueryState } from '@/ui/QueryState'
import { Switch } from '@/ui/Switch'

type Panel = { kind: 'source' } | { kind: 'destination'; editing?: Destination } | null

export function RoutingPage() {
  const connection = useConnection()
  const sources = useQuery(sourcesQuery(connection))
  const destinations = useQuery(destinationsQuery(connection))
  const [panel, setPanel] = useState<Panel>(null)

  const done = (message: string) => {
    setPanel(null)
    toast.success(message)
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Routes</h1>
          <p className="text-ink-2">
            Which senders the relay accepts, and where it passes their events on.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setPanel({ kind: 'source' })}>New source</Button>
          <Button
            variant="primary"
            onClick={() => setPanel({ kind: 'destination' })}
            disabled={!sources.data?.length}
          >
            New destination
          </Button>
        </div>
      </div>

      <QueryState query={sources} what="sources">
        {(list) =>
          list.length === 0 ? (
            <p className="rounded-sheet border border-dashed border-line-strong p-8 text-center text-ink-2">
              No sources yet. Create one for each system that sends you webhooks.
            </p>
          ) : (
            <div className="flex flex-col gap-6">
              {list.map((s) => (
                <SourceSheet
                  key={s.id}
                  source={s}
                  colour={lineColour(
                    s.slug,
                    list.map((x) => x.slug),
                  )}
                  destinations={(destinations.data ?? []).filter((d) => d.sourceId === s.id)}
                  onEdit={(d) => setPanel({ kind: 'destination', editing: d })}
                />
              ))}
            </div>
          )
        }
      </QueryState>

      <Drawer
        isOpen={panel !== null}
        onClose={() => setPanel(null)}
        title={
          panel?.kind === 'source'
            ? 'New source'
            : panel?.editing
              ? `Edit ${panel.editing.name}`
              : 'New destination'
        }
      >
        {panel?.kind === 'source' && <SourceForm onDone={done} />}
        {panel?.kind === 'destination' && (
          <DestinationForm sources={sources.data ?? []} editing={panel.editing} onDone={done} />
        )}
      </Drawer>
    </div>
  )
}

function SourceSheet({
  source,
  colour,
  destinations,
  onEdit,
}: {
  source: Source
  colour: string
  destinations: Destination[]
  onEdit: (d: Destination) => void
}) {
  const rotate = useRotateSecret()
  const [confirmRotate, setConfirmRotate] = useState(false)
  const [secret, setSecret] = useState<string | null>(null)

  return (
    <section
      aria-labelledby={`source-${source.id}`}
      className="rounded-sheet border border-t-4 border-line bg-sheet"
      style={{ borderTopColor: colour }}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div>
          <h2
            id={`source-${source.id}`}
            className="font-display text-xl font-semibold tracking-tight"
          >
            {source.name}
          </h2>
          <p className="text-sm text-muted">
            Sends to <code className="text-ink-2">/ingest/{source.slug}</code>
          </p>
        </div>
        {confirmRotate ? (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Confirm secret rotation"
          >
            <span className="text-sm text-ink-2">The old secret stops working at once.</span>
            <Button
              variant="danger"
              disabled={rotate.isPending}
              onClick={async () => {
                const s = await rotate.mutateAsync(source.id)
                setSecret(s.secret)
                setConfirmRotate(false)
              }}
            >
              Rotate now
            </Button>
            <Button onClick={() => setConfirmRotate(false)}>Keep it</Button>
          </div>
        ) : (
          <Button onClick={() => setConfirmRotate(true)}>Rotate secret</Button>
        )}
      </header>
      {secret && (
        <div className="px-5 pb-4">
          <SecretNotice label="New webhook secret." secret={secret} />
        </div>
      )}
      {destinations.length === 0 ? (
        <p className="border-t border-line px-5 py-4 text-sm text-ink-2">
          Nothing receives these events yet. Add a destination to start forwarding.
        </p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {destinations.map((d) => (
            <DestinationRow key={d.id} destination={d} onEdit={() => onEdit(d)} />
          ))}
        </ul>
      )}
    </section>
  )
}

function DestinationRow({
  destination: d,
  onEdit,
}: {
  destination: Destination
  onEdit: () => void
}) {
  const setActive = useSetDestinationActive()
  const remove = useDeleteDestination()
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <li className="grid items-center gap-x-6 gap-y-2 px-5 py-3.5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <Link
          to="/deliveries"
          search={{ destination: d.id, status: 'dead' }}
          className="font-medium underline-offset-4 hover:text-route hover:underline"
        >
          {d.name}
        </Link>
        <p className="truncate text-sm text-muted">{hostOf(d.url)}</p>
      </div>
      <p className="truncate text-sm text-ink-2">
        {d.eventTypes.length ? (
          d.eventTypes.join(', ')
        ) : (
          <span className="text-muted">Every event</span>
        )}
      </p>
      {confirmDelete ? (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label={`Confirm deleting ${d.name}`}
        >
          <span className="text-sm text-ink-2">Delete with its history?</span>
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(d.id, {
                onSuccess: () => toast.success(`${d.name} deleted.`),
                onError: () => toast.error(`Could not delete ${d.name}.`),
              })
            }
          >
            Delete
          </Button>
          <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Switch
            isSelected={d.active}
            onChange={(active) =>
              setActive.mutate(
                { id: d.id, active },
                {
                  onSuccess: () =>
                    toast.success(
                      active ? `${d.name} is receiving events again.` : `${d.name} is paused.`,
                    ),
                  onError: () => toast.error(`Could not change ${d.name}.`),
                },
              )
            }
          >
            {d.active ? 'Active' : 'Paused'}
          </Switch>
          <Button onClick={onEdit}>Edit</Button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="rounded-control px-2 py-1 text-sm text-muted hover:text-fail"
          >
            Delete
          </button>
        </div>
      )}
    </li>
  )
}
