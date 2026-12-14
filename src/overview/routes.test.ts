import { stats } from '@/demo/handlers'
import { createWorld } from '@/demo/store'
import { layoutNetwork, routeHealth } from './routes'
import { SERVICE_LABEL, boardSummary, lineColour, serviceOf } from './service'
import { stats as schema } from '@/api/schemas'

const now = Date.UTC(2026, 11, 9, 15, 0)
const data = schema.parse(JSON.parse(JSON.stringify(stats(createWorld(now), now))))

describe('layoutNetwork', () => {
  const net = layoutNetwork(data)

  it('draws one line per source and one branch per destination', () => {
    expect(net.lines.map((l) => l.source.slug)).toEqual(['billing', 'identity', 'shop'])
    expect(net.lines.flatMap((l) => l.branches)).toHaveLength(data.destinations.length)
  })

  it('bends every branch at exactly 45 degrees', () => {
    for (const line of net.lines) {
      for (const b of line.branches.slice(1)) {
        const [, , , , splitX, , diagX, diagY] = b.path.split(' ')
        expect(Number(diagX) - Number(splitX)).toBe(Number(diagY) - line.y)
      }
    }
  })

  it('keeps lines apart and puts every station in its own row', () => {
    const ys = net.lines.flatMap((l) => l.branches.map((b) => b.y))
    expect(new Set(ys).size).toBe(ys.length)
    expect(net.height).toBeGreaterThan(Math.max(...ys))
  })
})

describe('service', () => {
  const byName = (name: string) => data.destinations.find((d) => d.name === name)!

  it('speaks like a status board', () => {
    expect(serviceOf(byName('Ledger'))).toBe('disruption')
    expect(serviceOf(byName('Old analytics'))).toBe('suspended')
    expect(SERVICE_LABEL[serviceOf(byName('CRM contacts'))]).toBe('Good service')
  })

  it('names the disrupted route in the summary', () => {
    expect(boardSummary(data)).toEqual({ text: 'Disruption to Ledger.', worst: 'disruption' })
  })

  it('reports good service when nothing is wrong', () => {
    const calm = {
      ...data,
      destinations: data.destinations
        .filter((d) => d.name !== 'Ledger')
        .map((d) => ({ ...d, hours: d.hours.map((h) => ({ ...h, retrying: 0, dead: 0 })) })),
    }
    expect(boardSummary(calm).text).toBe('Good service on all 5 routes.')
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

describe('lineColour', () => {
  it('gives a source the same colour whatever order the list is in', () => {
    expect(lineColour('shop', ['shop', 'billing', 'identity'])).toBe(
      lineColour('shop', ['billing', 'identity', 'shop']),
    )
    expect(lineColour('billing', ['shop', 'billing'])).toBe('var(--color-metro-1)')
  })
})
