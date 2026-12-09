/*
 * A day of made-up traffic for the demo, generated deterministically so screenshots
 * and tests see the same world. It behaves like webhook-relay: events belong to a
 * source, each matching destination gets a delivery, and retrying a dead delivery
 * resets it.
 */

export interface DemoSource {
  id: string
  slug: string
  name: string
  secret: string
  createdAt: Date
}

export interface DemoDestination {
  id: string
  sourceId: string
  name: string
  url: string
  secret: string
  eventTypes: string[]
  active: boolean
  createdAt: Date
}

export interface DemoEvent {
  id: string
  sourceId: string
  externalId: string
  type: string
  payload: unknown
  headers: Record<string, string>
  receivedAt: Date
}

export interface DemoDelivery {
  id: string
  eventId: string
  destinationId: string
  status: 'pending' | 'retrying' | 'succeeded' | 'dead'
  attempts: number
  nextAttemptAt: Date
  lastStatusCode: number | null
  lastError: string | null
  deliveredAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface DemoWorld {
  sources: DemoSource[]
  destinations: DemoDestination[]
  events: DemoEvent[]
  deliveries: DemoDelivery[]
  seq: number
}

function prng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const hex = (n: number, width = 8) => n.toString(16).padStart(width, '0')
export const uuid = (n: number) =>
  `${hex(n)}-${hex(n % 65536, 4)}-4${hex(n % 4096, 3)}-8${hex(n % 4096, 3)}-${hex(n, 12)}`

interface Plan {
  name: string
  url: string
  types: string[]
  retry: number
  fail: number
  active?: boolean
  /** Hours ago, inclusive, when the destination was refusing most requests. */
  outage?: [number, number]
}

const SOURCES: { slug: string; name: string; types: string[]; perHour: number; plans: Plan[] }[] = [
  {
    slug: 'billing',
    name: 'Billing API',
    types: ['invoice.paid', 'invoice.created', 'invoice.voided', 'subscription.renewed'],
    perHour: 26,
    plans: [
      {
        name: 'CRM sync',
        url: 'https://crm.northwind.example/hooks/billing',
        types: [],
        retry: 0.004,
        fail: 0,
      },
      {
        name: 'Ledger',
        url: 'https://ledger.finops.example/in',
        types: ['invoice.paid', 'invoice.voided'],
        retry: 0.01,
        fail: 0.002,
        outage: [3, 1],
      },
      {
        name: 'Slack alerts',
        url: 'https://hooks.slack.example/T0/B0',
        types: ['invoice.voided'],
        retry: 0,
        fail: 0,
      },
    ],
  },
  {
    slug: 'shop',
    name: 'Storefront',
    types: ['order.placed', 'order.shipped', 'order.refunded', 'cart.abandoned'],
    perHour: 34,
    plans: [
      {
        name: 'Warehouse',
        url: 'https://wms.example.net/webhooks',
        types: ['order.placed', 'order.refunded'],
        retry: 0.012,
        fail: 0,
      },
      {
        name: 'Email service',
        url: 'https://mail.example.org/events',
        types: [],
        retry: 0.002,
        fail: 0,
      },
      {
        name: 'Old analytics',
        url: 'https://legacy.example.com/collect',
        types: [],
        retry: 0,
        fail: 0,
        active: false,
      },
    ],
  },
  {
    slug: 'identity',
    name: 'Identity',
    types: ['user.created', 'user.deleted'],
    perHour: 6,
    plans: [
      {
        name: 'CRM contacts',
        url: 'https://crm.northwind.example/hooks/users',
        types: [],
        retry: 0,
        fail: 0,
      },
    ],
  },
]

export function createWorld(now = Date.now(), seed = 42): DemoWorld {
  const rand = prng(seed)
  const world: DemoWorld = { sources: [], destinations: [], events: [], deliveries: [], seq: 1 }
  const next = () => world.seq++
  const created = new Date(now - 40 * 86_400_000)
  const plans = new Map<string, Plan>()

  for (const s of SOURCES) {
    const source: DemoSource = {
      id: uuid(next()),
      slug: s.slug,
      name: s.name,
      secret: `whsec_demo_${s.slug}`,
      createdAt: created,
    }
    world.sources.push(source)
    for (const p of s.plans) {
      const d: DemoDestination = {
        id: uuid(next()),
        sourceId: source.id,
        name: p.name,
        url: p.url,
        secret: `dest_demo_${world.seq}`,
        eventTypes: p.types,
        active: p.active ?? true,
        createdAt: created,
      }
      world.destinations.push(d)
      plans.set(d.id, p)
    }
  }

  for (let h = 23; h >= 0; h--) {
    for (const s of SOURCES) {
      const source = world.sources.find((x) => x.slug === s.slug)!
      // Quieter overnight, busier in the afternoon.
      const curve = 0.45 + 0.55 * Math.sin(((23 - h) / 23) * Math.PI)
      const count = Math.round(s.perHour * curve * (0.75 + rand() * 0.5))
      for (let i = 0; i < count; i++) {
        const at = new Date(now - h * 3_600_000 - Math.floor(rand() * 3_540_000))
        const type = s.types[Math.floor(rand() * s.types.length)]!
        const n = next()
        const event: DemoEvent = {
          id: uuid(n),
          sourceId: source.id,
          externalId: `evt_${hex(n * 7919, 10)}`,
          type,
          payload: samplePayload(type, n, rand),
          headers: {
            'content-type': 'application/json',
            'user-agent': `${s.name.replace(' ', '')}/2.4`,
          },
          receivedAt: at,
        }
        world.events.push(event)

        for (const d of world.destinations) {
          if (d.sourceId !== source.id || !d.active) continue
          if (d.eventTypes.length > 0 && !d.eventTypes.includes(type)) continue
          const p = plans.get(d.id)!
          const inOutage = p.outage && h <= p.outage[0] && h >= p.outage[1]
          const r = rand()
          const status: DemoDelivery['status'] =
            inOutage && r < 0.4
              ? h === 1 && r < 0.2
                ? 'retrying'
                : 'dead'
              : r < p.fail
                ? 'dead'
                : r < p.fail + p.retry
                  ? 'retrying'
                  : 'succeeded'
          const error = inOutage
            ? 'HTTP 503: upstream connect error or disconnect/reset before headers'
            : 'timed out after 10000 ms'
          world.deliveries.push({
            id: uuid(next()),
            eventId: event.id,
            destinationId: d.id,
            status,
            attempts: status === 'succeeded' ? (rand() < 0.03 ? 2 : 1) : status === 'dead' ? 8 : 3,
            nextAttemptAt: new Date(at.getTime() + (status === 'retrying' ? 40 * 60_000 : 0)),
            lastStatusCode: status === 'succeeded' ? 200 : inOutage ? 503 : null,
            lastError:
              status === 'succeeded'
                ? null
                : status === 'dead'
                  ? `${error} (gave up after 8 attempts)`
                  : error,
            deliveredAt:
              status === 'succeeded'
                ? new Date(at.getTime() + 180 + Math.floor(rand() * 900))
                : null,
            createdAt: at,
            updatedAt: new Date(at.getTime() + (status === 'succeeded' ? 900 : 25 * 60_000)),
          })
        }
      }
    }
  }

  world.events.sort((a, b) => b.receivedAt.getTime() - a.receivedAt.getTime())
  return world
}

function samplePayload(type: string, n: number, rand: () => number): unknown {
  const [kind] = type.split('.')
  const amount = Math.round(900 + rand() * 48_000)
  switch (kind) {
    case 'invoice':
    case 'subscription':
      return {
        invoice: `in_${hex(n, 6)}`,
        customer: `cus_${hex(n * 31, 6)}`,
        amount,
        currency: 'eur',
        lines: 1 + Math.floor(rand() * 4),
      }
    case 'order':
    case 'cart':
      return {
        order: `ord_${hex(n, 6)}`,
        items: Array.from({ length: 1 + Math.floor(rand() * 3) }, (_, i) => ({
          sku: `SKU-${1000 + ((n + i) % 400)}`,
          qty: 1 + i,
        })),
        total: amount,
        currency: 'eur',
      }
    default:
      return { user: `usr_${hex(n, 6)}`, email: `person${n % 997}@example.com` }
  }
}
