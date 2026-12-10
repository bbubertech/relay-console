import { stats } from '@/demo/handlers'
import { createWorld } from '@/demo/store'
import { layoutRoutes, routeHealth } from './routes'
import { stats as schema } from '@/api/schemas'

const now = Date.UTC(2026, 11, 9, 15, 0)
const data = schema.parse(JSON.parse(JSON.stringify(stats(createWorld(now), now))))

describe('layoutRoutes', () => {
  const map = layoutRoutes(data)

  it('draws one route per destination, starting at its own source', () => {
    expect(map.routes).toHaveLength(data.destinations.length)
    for (const r of map.routes) {
      const source = map.sources.find(
        (s) => data.sources.find((x) => x.id === s.id)!.slug === r.sourceSlug,
      )!
      expect(r.from.y).toBe(source.y)
    }
  })

  it('centres each source on its destinations', () => {
    const billing = map.sources.find((s) => s.name === 'Billing API')!
    const ys = map.destinations.filter((d) => d.stats.source === 'billing').map((d) => d.y)
    expect(billing.y).toBe((Math.min(...ys) + Math.max(...ys)) / 2)
  })

  it('makes busier routes thicker', () => {
    const crm = map.routes.find((r) => r.destination.name === 'CRM sync')!
    const slack = map.routes.find((r) => r.destination.name === 'Slack alerts')!
    expect(crm.width).toBeGreaterThan(slack.width)
  })
})

describe('routeHealth', () => {
  const byName = (name: string) => data.destinations.find((d) => d.name === name)!

  it('marks the destination in an outage as failing', () => {
    expect(routeHealth(byName('Ledger'))).toBe('failing')
  })

  it('shows paused destinations as paused, whatever their history', () => {
    expect(routeHealth(byName('Old analytics'))).toBe('paused')
  })

  it('forgets failures older than three hours', () => {
    const d = byName('CRM sync')
    const old = {
      ...d,
      hours: d.hours.map((h, i) => (i === 0 ? { ...h, dead: 5 } : { ...h, dead: 0, retrying: 0 })),
    }
    expect(routeHealth(old)).toBe('flowing')
  })
})

describe('groupFailures', async () => {
  const { groupFailures } = await import('./NeedsAttention')

  it('folds failures into one entry per destination, worst first', () => {
    const f = (destination: string, status: 'dead' | 'retrying', minutes: number) => ({
      deliveryId: `${destination}-${minutes}`,
      destination,
      eventType: 'invoice.paid',
      externalId: 'evt',
      status,
      attempts: 3,
      lastError: `error at ${minutes}`,
      updatedAt: new Date(Date.UTC(2026, 0, 1, 12, minutes)),
    })
    const groups = groupFailures([
      f('CRM', 'retrying', 5),
      f('Ledger', 'dead', 1),
      f('Ledger', 'dead', 9),
      f('Ledger', 'retrying', 3),
    ])

    expect(groups.map((g) => [g.destination, g.dead, g.retrying])).toEqual([
      ['Ledger', 2, 1],
      ['CRM', 0, 1],
    ])
    expect(groups[0]!.latest.lastError).toBe('error at 9')
  })
})
