import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import { statsQuery } from '@/api/queries'
import { useConnection } from '@/app/connection-context'
import { formatNumber } from '@/app/format'
import { clock } from '@/app/format-time'
import { NeedsAttention } from '@/overview/NeedsAttention'
import { NetworkMap } from '@/overview/NetworkMap'
import { boardSummary } from '@/overview/service'
import { StatusBoard } from '@/overview/StatusBoard'
import { Throughput } from '@/overview/Throughput'
import { cx } from '@/ui/cx'
import { QueryState } from '@/ui/QueryState'

export function OverviewPage() {
  const connection = useConnection()
  const query = useQuery(statsQuery(connection))

  return (
    <QueryState query={query} what="the relay's numbers">
      {(stats) => {
        const summary = boardSummary(stats)
        const { received, succeeded, retrying, dead } = stats.totals
        const Icon = summary.worst === 'good' ? CheckCircle2 : AlertTriangle
        return (
          <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b-[3px] border-ink pb-3">
                <div>
                  <h1 className="text-3xl leading-none font-bold tracking-tight">Service status</h1>
                  <p
                    className={cx(
                      'mt-2.5 flex items-center gap-2 font-semibold',
                      summary.worst === 'disruption' && 'text-fail',
                      summary.worst === 'delays' && 'text-warn',
                      summary.worst === 'good' && 'text-ok',
                    )}
                  >
                    <Icon aria-hidden className="size-4.5" strokeWidth={2.25} />
                    {summary.text}
                  </p>
                </div>
                <p className="flex items-center gap-1.5 text-sm text-muted">
                  <Clock aria-hidden className="size-3.5" />
                  Updated {clock(stats.generatedAt)}, refreshes every 15 seconds
                </p>
              </div>

              <div className="grid overflow-hidden rounded-sheet border border-line bg-sheet lg:grid-cols-[minmax(340px,400px)_1fr]">
                <div className="border-line lg:border-r">
                  <StatusBoard stats={stats} />
                </div>
                <div className="hidden px-4 pt-5 pb-3 md:block">
                  <NetworkMap stats={stats} />
                </div>
              </div>
            </div>

            <div className="grid items-start gap-x-10 gap-y-10 lg:grid-cols-[1.6fr_1fr]">
              <section aria-labelledby="day-heading" className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
                  <h2 id="day-heading" className="text-lg font-bold">
                    Last 24 hours
                  </h2>
                  <p className="tabular text-sm text-ink-2">
                    {formatNumber(received)} webhooks in, {formatNumber(succeeded)} deliveries out,{' '}
                    {formatNumber(retrying)} retrying, {formatNumber(dead)} gave up
                  </p>
                </div>
                <div className="pt-4">
                  <Throughput stats={stats} />
                </div>
              </section>
              <section aria-labelledby="disruptions-heading">
                <h2
                  id="disruptions-heading"
                  className="border-b-2 border-ink pb-2 text-lg font-bold"
                >
                  Disruptions
                </h2>
                <NeedsAttention failures={stats.failures} destinations={stats.destinations} />
              </section>
            </div>
          </div>
        )
      }}
    </QueryState>
  )
}
