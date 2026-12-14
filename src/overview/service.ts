import type { DestinationStats, Stats } from '@/api/schemas'
import { routeHealth } from './routes'

/**
 * Delivery health in the words of a transit status board. "Disruption" reads faster
 * than "3 dead deliveries in the last 3 hours", and it is the question people ask.
 */
export type Service = 'good' | 'delays' | 'disruption' | 'suspended' | 'quiet'

export const SERVICE_LABEL: Record<Service, string> = {
  good: 'Good service',
  delays: 'Delays',
  disruption: 'Disruption',
  suspended: 'Suspended',
  quiet: 'No traffic',
}

const fromHealth = {
  flowing: 'good',
  retrying: 'delays',
  failing: 'disruption',
  paused: 'suspended',
  quiet: 'quiet',
} as const satisfies Record<ReturnType<typeof routeHealth>, Service>

export const serviceOf = (d: DestinationStats): Service => fromHealth[routeHealth(d)]

/** One line for the top of the board, naming the worst thing first. */
export function boardSummary(stats: Stats): { text: string; worst: Service } {
  const services = stats.destinations.map(serviceOf)
  const count = (s: Service) => services.filter((x) => x === s).length
  const live = services.filter((s) => s !== 'suspended').length
  const routes = (n: number) => `${n} ${n === 1 ? 'route' : 'routes'}`

  if (count('disruption')) {
    const names = stats.destinations.filter((d) => serviceOf(d) === 'disruption').map((d) => d.name)
    const where = names.length === 1 ? ` to ${names[0]}` : ` on ${routes(names.length)}`
    return { text: `Disruption${where}.`, worst: 'disruption' }
  }
  if (count('delays')) return { text: `Delays on ${routes(count('delays'))}.`, worst: 'delays' }
  if (live === 0) return { text: 'No routes are running.', worst: 'quiet' }
  return { text: `Good service on all ${routes(live)}.`, worst: 'good' }
}

/**
 * Each source line takes a metro colour by its slug's place in alphabetical order,
 * so the board, the map and the routes page agree whatever order they list sources in.
 */
export function lineColour(slug: string, slugs: readonly string[]): string {
  const index = Math.max(0, [...slugs].sort().indexOf(slug))
  return `var(--color-metro-${(index % 5) + 1})`
}
