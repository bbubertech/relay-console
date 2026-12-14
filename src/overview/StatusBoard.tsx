import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { Stats } from '@/api/schemas'
import { formatNumber, hostOf } from '@/app/format'
import { ServiceBadge } from '@/ui/ServiceBadge'
import { lineColour, serviceOf } from './service'

/** Every route, grouped by source line, with its service status. Rows open the deliveries. */
export function StatusBoard({ stats }: { stats: Stats }) {
  const slugs = stats.sources.map((s) => s.slug)
  return (
    <div className="divide-y divide-line">
      {stats.sources.map((source) => {
        const dests = stats.destinations.filter((d) => d.source === source.slug)
        return (
          <section key={source.id} aria-labelledby={`line-${source.id}`}>
            <header className="flex items-center gap-3 px-4 pt-3 pb-2">
              <span
                aria-hidden
                className="h-4 w-1.5 rounded-[1px]"
                style={{ background: lineColour(source.slug, slugs) }}
              />
              <h3 id={`line-${source.id}`} className="font-bold">
                {source.name}
              </h3>
              <span className="tabular ml-auto text-sm text-muted">
                {formatNumber(source.received)} webhooks in 24 h
              </span>
            </header>
            {dests.length === 0 ? (
              <p className="px-4 pb-3 text-sm text-muted">No destinations on this line.</p>
            ) : (
              <ul className="pb-1.5">
                {dests.map((d) => {
                  const service = serviceOf(d)
                  return (
                    <li key={d.id}>
                      <Link
                        to="/deliveries"
                        search={{
                          destination: d.id,
                          status: service === 'delays' ? 'retrying' : 'dead',
                        }}
                        className="group flex min-h-11 items-center gap-3 px-4 py-1.5 transition-colors hover:bg-ground focus-visible:bg-ground"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{d.name}</span>
                          <span className="block truncate text-xs text-muted">{hostOf(d.url)}</span>
                        </span>
                        <ServiceBadge service={service} />
                        <ChevronRight
                          aria-hidden
                          className="size-4 text-line-strong transition-colors group-hover:text-ink"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
