import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { Stats } from '@/api/schemas'
import { formatNumber } from '@/app/format'
import { NETWORK, layoutNetwork, type Branch } from './routes'
import { SERVICE_LABEL, lineColour, serviceOf } from './service'

/**
 * The relay drawn as a metro map. Lines are sources, stations are destinations.
 * A station's marker says how its deliveries are going; a suspended branch is dashed.
 */
export function NetworkMap({ stats }: { stats: Stats }) {
  const net = layoutNetwork(stats)
  const reduce = useReducedMotion()
  const [focus, setFocus] = useState<string | null>(null)
  const { width, terminusX, stationX } = NETWORK

  const slugs = net.lines.map((l) => l.source.slug)
  return (
    <svg
      viewBox={`0 0 ${width} ${net.height}`}
      className="w-full"
      role="group"
      aria-label="Network map: sources as lines, destinations as stations"
    >
      {net.lines.map((line) => {
        const colour = lineColour(line.source.slug, slugs)
        return (
          <g key={line.source.id}>
            {/* Suspended branches go underneath, so the shared trunk keeps the line colour. */}
            {[...line.branches]
              .sort((a, b) => Number(b.health === 'paused') - Number(a.health === 'paused'))
              .map((b, i) => (
                <motion.path
                  key={b.destination.id}
                  d={b.path}
                  fill="none"
                  stroke={b.health === 'paused' ? 'var(--color-line-strong)' : colour}
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={b.health === 'paused' ? '1 11' : undefined}
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{
                    pathLength: 1,
                    opacity: focus && focus !== b.destination.id ? 0.25 : 1,
                  }}
                  transition={{
                    pathLength: {
                      duration: 0.7,
                      delay: 0.1 * line.index + 0.06 * i,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { duration: 0.15 },
                  }}
                />
              ))}

            {/* Terminus: the source, drawn as a long interchange-style bar. */}
            <rect
              x={terminusX - 9}
              y={line.y - 9}
              width={18}
              height={18}
              rx={2}
              fill="var(--color-sheet)"
              stroke="var(--color-ink)"
              strokeWidth={3}
            />
            <text x={terminusX - 10} y={line.y - 20} className="fill-ink text-[15px] font-bold">
              {line.source.name}
            </text>
            <text x={terminusX + 16} y={line.y + 26} className="tabular fill-muted text-[12px]">
              {formatNumber(line.source.received)} in 24 h
            </text>

            {line.branches.map((b) => (
              <Station
                key={b.destination.id}
                branch={b}
                colour={colour}
                x={stationX}
                dimmed={!!focus && focus !== b.destination.id}
                onFocus={setFocus}
              />
            ))}
          </g>
        )
      })}
    </svg>
  )
}

function Station({
  branch,
  colour,
  x,
  dimmed,
  onFocus,
}: {
  branch: Branch
  colour: string
  x: number
  dimmed: boolean
  onFocus: (id: string | null) => void
}) {
  const d = branch.destination
  const service = serviceOf(d)
  const y = branch.y
  return (
    <Link
      to="/deliveries"
      search={{ destination: d.id, status: service === 'delays' ? 'retrying' : 'dead' }}
      aria-label={`${d.name}: ${SERVICE_LABEL[service]}`}
      onMouseEnter={() => onFocus(d.id)}
      onMouseLeave={() => onFocus(null)}
      onFocus={() => onFocus(d.id)}
      onBlur={() => onFocus(null)}
      className="group outline-none"
      style={{ opacity: dimmed ? 0.35 : 1 }}
    >
      <rect
        x={x - 16}
        y={y - 22}
        width={NETWORK.width - x + 14}
        height={44}
        rx={3}
        className="fill-transparent transition-colors group-hover:fill-ground group-focus-visible:fill-ground group-focus-visible:stroke-route"
        strokeWidth={2}
      />
      {service === 'disruption' ? (
        <g>
          <rect
            x={x - 10}
            y={y - 10}
            width={20}
            height={20}
            rx={2}
            fill="var(--color-fail)"
            transform={`rotate(45 ${x} ${y})`}
          />
          <text x={x} y={y + 4.5} textAnchor="middle" className="fill-white text-[13px] font-bold">
            !
          </text>
        </g>
      ) : service === 'delays' ? (
        <circle
          cx={x}
          cy={y}
          r={9}
          fill="var(--color-warn)"
          stroke="var(--color-sheet)"
          strokeWidth={3}
        />
      ) : (
        <circle
          cx={x}
          cy={y}
          r={8}
          fill="var(--color-sheet)"
          stroke={service === 'suspended' ? 'var(--color-line-strong)' : colour}
          strokeWidth={4}
        />
      )}
      <text x={x + 22} y={y - 2} className="fill-ink text-[15px] font-semibold">
        {d.name}
      </text>
      <text
        x={x + 22}
        y={y + 16}
        className={
          service === 'disruption'
            ? 'fill-fail text-[12.5px] font-semibold'
            : service === 'delays'
              ? 'fill-warn text-[12.5px] font-semibold'
              : 'fill-muted text-[12.5px]'
        }
      >
        {SERVICE_LABEL[service]}
      </text>
    </Link>
  )
}
