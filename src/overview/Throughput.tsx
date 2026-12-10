import { AxisBottom } from '@visx/axis'
import { Group } from '@visx/group'
import { scaleBand, scaleLinear } from '@visx/scale'
import { BarStack } from '@visx/shape'
import type { Stats } from '@/api/schemas'
import { formatNumber } from '@/app/format'
import { useWidth } from '@/ui/useWidth'

type Key = 'succeeded' | 'retrying' | 'dead'
const KEYS: Key[] = ['succeeded', 'retrying', 'dead']
const COLOURS: Record<Key, string> = {
  succeeded: 'var(--color-ok)',
  retrying: 'var(--color-warn)',
  dead: 'var(--color-fail)',
}
const LABELS: Record<Key, string> = {
  succeeded: 'Delivered',
  retrying: 'Retrying',
  dead: 'Gave up',
}

const hourLabel = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Deliveries per hour across every destination, stacked by outcome. */
export function Throughput({ stats }: { stats: Stats }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const height = 200
  const margin = { top: 8, bottom: 26 }

  const rows = (stats.destinations[0]?.hours ?? []).map((h, i) => {
    const row = { hour: h.hour, succeeded: 0, retrying: 0, dead: 0 }
    for (const d of stats.destinations) {
      const c = d.hours[i]
      if (!c) continue
      row.succeeded += c.succeeded
      row.retrying += c.retrying
      row.dead += c.dead
    }
    return row
  })
  const peak = Math.max(1, ...rows.map((r) => r.succeeded + r.retrying + r.dead))

  const x = scaleBand<Date>({ domain: rows.map((r) => r.hour), range: [0, width], padding: 0.28 })
  const y = scaleLinear<number>({
    domain: [0, peak],
    range: [height - margin.bottom, margin.top],
    nice: true,
  })

  return (
    <figure className="flex flex-col gap-3">
      <div ref={ref} className="w-full">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Deliveries per hour over the last 24 hours, at most ${formatNumber(peak)} in one hour`}
        >
          <Group>
            {y.ticks(3).map((t) => (
              <line
                key={t}
                x1={0}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--color-line)"
                strokeDasharray={t === 0 ? undefined : '2 4'}
              />
            ))}
            <BarStack
              data={rows}
              keys={KEYS}
              x={(r) => r.hour}
              xScale={x}
              yScale={y}
              color={(k) => COLOURS[k]}
            >
              {(stacks) =>
                stacks.map((stack) =>
                  stack.bars.map((bar) =>
                    bar.height > 0 ? (
                      <rect
                        key={`${stack.index}-${bar.index}`}
                        x={bar.x}
                        y={bar.y}
                        width={bar.width}
                        height={bar.height}
                        fill={bar.color}
                        rx={1.5}
                      >
                        <title>{`${hourLabel.format(rows[bar.index]!.hour)}: ${formatNumber(rows[bar.index]![bar.key])} ${LABELS[bar.key].toLowerCase()}`}</title>
                      </rect>
                    ) : null,
                  ),
                )
              }
            </BarStack>
            <AxisBottom
              top={height - margin.bottom}
              scale={x}
              hideAxisLine
              hideTicks
              tickValues={rows.filter((_, i) => i % 6 === 0).map((r) => r.hour)}
              tickFormat={(d) => hourLabel.format(d)}
              tickLabelProps={{
                fill: 'var(--color-muted)',
                fontSize: 12,
                textAnchor: 'start',
                dx: -4,
              }}
            />
          </Group>
        </svg>
      </div>
      <figcaption className="flex flex-wrap gap-5 text-sm text-muted">
        {KEYS.map((k) => (
          <span key={k} className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className="size-2.5 rounded-[3px]"
              style={{ background: COLOURS[k] }}
            />
            {LABELS[k]}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
