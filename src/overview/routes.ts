import type { DestinationStats, HourCell, Stats } from '@/api/schemas'

export type RouteHealth = 'flowing' | 'retrying' | 'failing' | 'quiet' | 'paused'

export interface RouteNode {
  id: string
  name: string
  y: number
}

export interface Route {
  destination: DestinationStats
  sourceSlug: string
  from: { x: number; y: number }
  to: { x: number; y: number }
  path: string
  width: number
  health: RouteHealth
  /** Deliveries in the most recent hour, which sets how busy the pulses look. */
  lastHour: number
  rate: number | null
}

export interface RouteMap {
  width: number
  height: number
  sources: (RouteNode & { received: number })[]
  destinations: (RouteNode & { stats: DestinationStats })[]
  routes: Route[]
}

export const GEOMETRY = {
  width: 1000,
  row: 72,
  top: 36,
  sourceX: 250,
  destinationX: 620,
} as const

const sum = (cells: HourCell[]) => cells.reduce((n, c) => n + c.succeeded + c.retrying + c.dead, 0)

/**
 * Health looks at the last three hours, not the whole day: an outage that ended this
 * morning should not keep a route red all afternoon.
 */
export function routeHealth(d: DestinationStats): RouteHealth {
  if (!d.active) return 'paused'
  const recent = d.hours.slice(-3)
  if (recent.some((c) => c.dead > 0)) return 'failing'
  if (recent.some((c) => c.retrying > 0)) return 'retrying'
  return sum(d.hours) === 0 ? 'quiet' : 'flowing'
}

/** Lay out sources on the left, their destinations on the right, one curve per route. */
export function layoutRoutes(stats: Stats): RouteMap {
  const { row, top, sourceX, destinationX, width } = GEOMETRY
  const order = new Map(stats.sources.map((s, i) => [s.slug, i]))
  const dests = [...stats.destinations].sort(
    (a, b) =>
      (order.get(a.source) ?? 99) - (order.get(b.source) ?? 99) ||
      Number(b.active) - Number(a.active),
  )
  const destinations = dests.map((d, i) => ({ id: d.id, name: d.name, y: top + i * row, stats: d }))

  // A source sits at the middle of its own destinations, or in the next free row.
  let spare = top + dests.length * row
  const sources = stats.sources.map((s) => {
    const mine = destinations.filter((d) => d.stats.source === s.slug)
    const y = mine.length ? (mine[0]!.y + mine.at(-1)!.y) / 2 : (spare += row) - row
    return { id: s.id, name: s.name, y, received: s.received }
  })

  const maxVolume = Math.max(1, ...dests.map((d) => sum(d.hours)))
  const routes: Route[] = destinations.map(({ stats: d, y }) => {
    const source = sources.find((s) => stats.sources.find((x) => x.slug === d.source)?.id === s.id)
    const from = { x: sourceX, y: source?.y ?? y }
    const to = { x: destinationX, y }
    const mid = (from.x + to.x) / 2
    const done = d.succeeded + d.failed
    return {
      destination: d,
      sourceSlug: d.source,
      from,
      to,
      path: `M ${from.x} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x} ${to.y}`,
      // Square root keeps a busy route from drowning out the quiet ones.
      width: 1.5 + 6.5 * Math.sqrt(sum(d.hours) / maxVolume),
      health: routeHealth(d),
      lastHour: d.hours.length ? sum(d.hours.slice(-1)) : 0,
      rate: done ? d.succeeded / done : null,
    }
  })

  const height = Math.max(spare, top + Math.max(1, sources.length) * row) - row + top + 8
  return { width, height, sources, destinations, routes }
}
