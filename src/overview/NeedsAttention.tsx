import { Link } from '@tanstack/react-router'
import type { Stats } from '@/api/schemas'
import { plural, timeAgo } from '@/app/format'
import { Signal } from '@/ui/Signal'

interface Group {
  destination: string
  dead: number
  retrying: number
  latest: Stats['failures'][number]
}

/** Failures grouped by destination: one broken endpoint is one problem, not eight. */
export function groupFailures(failures: Stats['failures']): Group[] {
  const groups = new Map<string, Group>()
  for (const f of failures) {
    const g = groups.get(f.destination) ?? {
      destination: f.destination,
      dead: 0,
      retrying: 0,
      latest: f,
    }
    if (f.status === 'dead') g.dead++
    else g.retrying++
    if (f.updatedAt > g.latest.updatedAt) g.latest = f
    groups.set(f.destination, g)
  }
  return [...groups.values()].sort((a, b) => b.dead - a.dead || b.retrying - a.retrying)
}

export function NeedsAttention({
  failures,
  destinations,
}: {
  failures: Stats['failures']
  destinations: Stats['destinations']
}) {
  const idOf = (name: string) => destinations.find((d) => d.name === name)?.id
  if (failures.length === 0) {
    return (
      <p className="py-6 text-ink-2">
        Nothing is failing. Retries and deliveries that gave up show up here.
      </p>
    )
  }
  return (
    <ul className="-mx-5 divide-y divide-line">
      {groupFailures(failures).map((g) => (
        <li key={g.destination} className="flex flex-col gap-1.5 px-5 py-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <Link
              to="/deliveries"
              search={{
                destination: idOf(g.destination),
                status: g.dead > 0 ? 'dead' : 'retrying',
              }}
              className="truncate font-medium underline-offset-4 hover:text-route hover:underline"
            >
              {g.destination}
            </Link>
            <span className="shrink-0 text-sm text-muted">last {timeAgo(g.latest.updatedAt)}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {g.dead > 0 && (
              <Signal outcome="fail" label={`${plural(g.dead, 'gave up', 'gave up')}`} />
            )}
            {g.retrying > 0 && (
              <Signal outcome="warn" label={plural(g.retrying, 'retrying', 'retrying')} />
            )}
          </div>
          {g.latest.lastError && (
            <p className="line-clamp-2 font-mono text-xs leading-relaxed text-muted">
              {g.latest.lastError}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
