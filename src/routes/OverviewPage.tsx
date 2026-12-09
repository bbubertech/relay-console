import { useQuery } from '@tanstack/react-query'
import { statsQuery } from '@/api/queries'
import { useConnection } from '@/app/connection-context'
import { formatNumber } from '@/app/format'
import { headline } from '@/app/headline'
import { cx } from '@/ui/cx'
import { QueryState } from '@/ui/QueryState'

export function OverviewPage() {
  const connection = useConnection()
  const query = useQuery(statsQuery(connection))

  return (
    <QueryState query={query} what="the relay's numbers">
      {(stats) => {
        const { text, tone } = headline(stats)
        const { received, succeeded, retrying, dead } = stats.totals
        return (
          <div className="flex flex-col gap-8">
            <h1
              className={cx(
                'max-w-[26ch] font-display text-3xl leading-[1.1] font-semibold tracking-tight text-balance md:text-4xl',
                tone === 'fail' && 'text-fail',
              )}
            >
              {text}
            </h1>
            <dl className="tabular flex flex-wrap gap-x-12 gap-y-4">
              {[
                [received, 'received'],
                [succeeded, 'delivered'],
                [retrying, 'being retried'],
                [dead, 'gave up'],
              ].map(([n, label]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="font-display text-2xl font-semibold">
                    {formatNumber(n as number)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )
      }}
    </QueryState>
  )
}
