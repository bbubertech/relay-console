import type { DestinationStats, HourCell, Stats } from '@/api/schemas'

export type RouteHealth = 'flowing' | 'retrying' | 'failing' | 'quiet' | 'paused'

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

export interface Branch {
  destination: DestinationStats
  y: number
  path: string
  health: RouteHealth
}

export interface Line {
  source: Stats['sources'][number]
  index: number
  y: number
  branches: Branch[]
}

export interface Network {
  width: number
  height: number
  lines: Line[]
}

export const NETWORK = {
  width: 680,
  row: 56,
  gap: 26,
  top: 40,
  terminusX: 30,
  stationX: 400,
} as const

/**
 * A metro-style schematic: each source is a line that starts at its terminus and
 * splits into branches, one per destination, with straight runs and 45° bends.
 */
export function layoutNetwork(stats: Stats): Network {
  const { row, gap, top, terminusX, stationX, width } = NETWORK
  let y = top
  const lines: Line[] = stats.sources.map((source, index) => {
    const dests = stats.destinations
      .filter((d) => d.source === source.slug)
      .sort((a, b) => Number(b.active) - Number(a.active))
    const lineY = y
    const span = Math.max(0, dests.length - 1) * row
    // The trunk runs straight until there is just enough room left for the diagonals.
    const splitX = Math.max(terminusX + 120, stationX - 48 - span)
    const branches = dests.map((destination, i) => {
      const by = lineY + i * row
      const dy = by - lineY
      return {
        destination,
        y: by,
        path:
          dy === 0
            ? `M ${terminusX} ${lineY} H ${stationX}`
            : `M ${terminusX} ${lineY} H ${splitX} L ${splitX + dy} ${by} H ${stationX}`,
        health: routeHealth(destination),
      }
    })
    y += Math.max(1, dests.length) * row + gap
    return { source, index, y: lineY, branches }
  })
  return { width, height: y - gap - row + top, lines }
}
