import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { Stats } from '@/api/schemas'
import { formatNumber, hostOf } from '@/app/format'
import { cx } from '@/ui/cx'
import { Signal, type Outcome } from '@/ui/Signal'
import { GEOMETRY, layoutRoutes, type Route, type RouteHealth } from './routes'

const stroke: Record<RouteHealth, string> = {
  flowing: 'var(--color-route)',
  retrying: 'var(--color-warn)',
  failing: 'var(--color-fail)',
  quiet: 'var(--color-line-strong)',
  paused: 'var(--color-line-strong)',
}

const outcome: Record<RouteHealth, Outcome> = {
  flowing: 'ok',
  retrying: 'warn',
  failing: 'fail',
  quiet: 'idle',
  paused: 'idle',
}

const word: Record<RouteHealth, string> = {
  flowing: 'Delivering',
  retrying: 'Retrying',
  failing: 'Failing',
  quiet: 'Quiet',
  paused: 'Paused',
}

const percent = (rate: number | null) =>
  rate === null
    ? 'no traffic'
    : rate === 1
      ? '100%'
      : `${(Math.floor(rate * 1000) / 10).toFixed(1)}%`

/**
 * Sources on the left, destinations on the right, one curve per route. Line weight
 * follows the day's volume and colour the last three hours' health. Pulses travel
 * along each live route at a pace set by the last hour's traffic.
 */
export function RouteMap({ stats }: { stats: Stats }) {
  const map = layoutRoutes(stats)
  const reduce = useReducedMotion()
  const [focus, setFocus] = useState<string | null>(null)
  const { width, sourceX, destinationX } = GEOMETRY

  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${map.height}`}
        className="hidden w-full md:block"
        role="group"
        aria-label="Routes from sources to destinations"
      >
        <g fill="none">
          {map.routes.map((r, i) => (
            <motion.path
              key={r.destination.id}
              id={`route-${r.destination.id}`}
              d={r.path}
              stroke={stroke[r.health]}
              strokeWidth={r.width}
              strokeLinecap="round"
              strokeDasharray={r.health === 'paused' ? '2 7' : undefined}
              initial={reduce || r.health === 'paused' ? false : { pathLength: 0 }}
              animate={{
                pathLength: 1,
                opacity:
                  focus && focus !== r.destination.id ? 0.18 : r.health === 'flowing' ? 0.62 : 1,
              }}
              transition={{
                pathLength: { duration: 0.9, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.2 },
              }}
            />
          ))}
        </g>

        {!reduce &&
          map.routes.map((r) => (
            <Pulses
              key={r.destination.id}
              route={r}
              dimmed={!!focus && focus !== r.destination.id}
            />
          ))}

        {map.sources.map((s) => (
          <g key={s.id}>
            <circle cx={sourceX} cy={s.y} r={6} fill="var(--color-ink)" />
            <text
              x={sourceX - 20}
              y={s.y - 3}
              textAnchor="end"
              className="fill-ink font-display text-[17px] font-semibold"
            >
              {s.name}
            </text>
            <text
              x={sourceX - 20}
              y={s.y + 16}
              textAnchor="end"
              className="tabular fill-muted text-[13px]"
            >
              {formatNumber(s.received)} received
            </text>
          </g>
        ))}

        {map.routes.map((r) => {
          const d = r.destination
          return (
            <Link
              key={d.id}
              to="/deliveries"
              search={{ destination: d.id, status: r.health === 'retrying' ? 'retrying' : 'dead' }}
              aria-label={`${d.name}: ${word[r.health]}, ${percent(r.rate)} delivered today`}
              onMouseEnter={() => setFocus(d.id)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(d.id)}
              onBlur={() => setFocus(null)}
              className="group outline-none"
            >
              <rect
                x={destinationX - 14}
                y={r.to.y - 28}
                width={width - destinationX + 14}
                height={56}
                rx={10}
                className="fill-transparent transition-colors group-hover:fill-sheet group-focus-visible:fill-sheet group-focus-visible:stroke-route"
                strokeWidth={2}
              />
              <circle cx={destinationX} cy={r.to.y} r={6} fill={stroke[r.health]} />
              <text
                x={destinationX + 18}
                y={r.to.y - 3}
                className={cx(
                  'font-display text-[16px] font-semibold',
                  d.active ? 'fill-ink' : 'fill-muted',
                )}
              >
                {d.name}
              </text>
              <text x={destinationX + 18} y={r.to.y + 16} className="fill-muted text-[13px]">
                {hostOf(d.url)}
              </text>
              <text
                x={width - 14}
                y={r.to.y - 3}
                textAnchor="end"
                className="tabular fill-ink font-display text-[16px] font-semibold"
              >
                {d.active ? percent(r.rate) : '—'}
              </text>
              <text
                x={width - 14}
                y={r.to.y + 16}
                textAnchor="end"
                className={cx(
                  'text-[13px]',
                  r.health === 'failing'
                    ? 'fill-fail'
                    : r.health === 'retrying'
                      ? 'fill-warn'
                      : 'fill-muted',
                )}
              >
                {word[r.health]}
              </text>
            </Link>
          )
        })}
      </svg>

      {/* On narrow screens the curves would be unreadable; a list says the same thing. */}
      <ul className="divide-y divide-line md:hidden">
        {map.routes.map((r) => (
          <li key={r.destination.id} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{r.destination.name}</p>
              <p className="truncate text-sm text-muted">
                from {r.sourceSlug} to {hostOf(r.destination.url)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="tabular font-display font-semibold">
                {r.destination.active ? percent(r.rate) : '—'}
              </span>
              <Signal outcome={outcome[r.health]} label={word[r.health]} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function Pulses({ route, dimmed }: { route: Route; dimmed: boolean }) {
  if (route.health === 'paused' || route.lastHour === 0) return null
  const count = Math.min(4, Math.ceil(route.lastHour / 12))
  const duration = 3.2
  return (
    <g aria-hidden opacity={dimmed ? 0.15 : 1} className="transition-opacity">
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} r={Math.max(2.4, route.width / 2 + 0.6)} fill={stroke[route.health]}>
          <animateMotion
            dur={`${duration}s`}
            begin={`-${(i * duration) / count}s`}
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.4 0 0.6 1"
            keyTimes="0;1"
          >
            <mpath href={`#route-${route.destination.id}`} />
          </animateMotion>
        </circle>
      ))}
    </g>
  )
}
