import { http, HttpResponse, type HttpHandler } from 'msw'
import { DEMO_PATH, DEMO_TOKEN } from '@/api/connection'
import { createWorld, uuid, type DemoDelivery, type DemoWorld } from './store'

/**
 * A Mock Service Worker version of webhook-relay's admin API, answering with the
 * same shapes and status codes. Used by the demo mode and by the tests.
 */
export function demoHandlers(world: DemoWorld = createWorld()): HttpHandler[] {
  const base = `*${DEMO_PATH}/api`
  const unauthorized = (request: Request) =>
    request.headers.get('authorization') !== `Bearer ${DEMO_TOKEN}`
      ? HttpResponse.json({ error: 'unauthorized' }, { status: 401 })
      : null

  const publicDestination = ({ secret: _s, ...d }: DemoWorld['destinations'][number]) => d
  const publicSource = ({ secret: _s, ...s }: DemoWorld['sources'][number]) => s
  const publicDelivery = ({ createdAt: _c, ...d }: DemoDelivery) => d

  return [
    http.get(
      `${base}/stats`,
      ({ request }) => unauthorized(request) ?? HttpResponse.json(stats(world)),
    ),

    http.get(
      `${base}/sources`,
      ({ request }) => unauthorized(request) ?? HttpResponse.json(world.sources.map(publicSource)),
    ),

    http.get(`${base}/destinations`, ({ request }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const source = new URL(request.url).searchParams.get('source')
      return HttpResponse.json(
        world.destinations.filter((d) => !source || d.sourceId === source).map(publicDestination),
      )
    }),

    http.get(`${base}/events`, ({ request }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const q = new URL(request.url).searchParams
      const limit = Math.min(200, Number(q.get('limit') ?? 50))
      const before = q.get('before')
      const rows = world.events.filter(
        (e) =>
          (!q.get('source') || e.sourceId === q.get('source')) &&
          (!q.get('type') || e.type === q.get('type')) &&
          (!before || e.receivedAt < new Date(before)),
      )
      const page = rows.slice(0, limit)
      return HttpResponse.json({
        data: page.map(({ payload: _p, headers: _h, ...e }) => e),
        next: rows.length > limit ? page.at(-1)!.receivedAt.toISOString() : null,
      })
    }),

    http.get(`${base}/events/:id`, ({ request, params }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const event = world.events.find((e) => e.id === params.id)
      if (!event) return HttpResponse.json({ error: 'not_found' }, { status: 404 })
      return HttpResponse.json({
        ...event,
        deliveries: world.deliveries
          .filter((d) => d.eventId === event.id)
          .map((d) => ({
            ...publicDelivery(d),
            destination: world.destinations.find((x) => x.id === d.destinationId)!.name,
          })),
      })
    }),

    http.get(`${base}/deliveries`, ({ request }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const q = new URL(request.url).searchParams
      const limit = Math.min(200, Number(q.get('limit') ?? 50))
      return HttpResponse.json(
        world.deliveries
          .filter(
            (d) =>
              (!q.get('status') || d.status === q.get('status')) &&
              (!q.get('destination') || d.destinationId === q.get('destination')),
          )
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, limit)
          .map(publicDelivery),
      )
    }),

    http.post(`${base}/deliveries/:id/retry`, ({ request, params }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const d = world.deliveries.find((x) => x.id === params.id)
      if (!d) return HttpResponse.json({ error: 'not_found' }, { status: 404 })
      if (d.status !== 'dead' && d.status !== 'retrying') {
        return HttpResponse.json({ error: 'not_retryable', status: d.status }, { status: 409 })
      }
      Object.assign(d, {
        status: 'pending',
        attempts: 0,
        nextAttemptAt: new Date(),
        updatedAt: new Date(),
      })
      // In the demo, the destination has recovered by the time the retry runs.
      setTimeout(() => {
        Object.assign(d, {
          status: 'succeeded',
          attempts: 1,
          lastStatusCode: 200,
          lastError: null,
          deliveredAt: new Date(),
          updatedAt: new Date(),
        })
      }, 1200)
      return HttpResponse.json(publicDelivery(d), { status: 202 })
    }),

    http.post(`${base}/sources`, async ({ request }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const body = (await request.json()) as { slug?: string; name?: string }
      const issues = [
        ...(!body.slug || !/^[a-z0-9-]{1,64}$/.test(body.slug)
          ? [{ path: 'slug', message: 'Use lowercase letters, numbers and dashes' }]
          : []),
        ...(!body.name ? [{ path: 'name', message: 'Give the source a name' }] : []),
      ]
      if (issues.length)
        return HttpResponse.json({ error: 'validation_failed', issues }, { status: 422 })
      if (world.sources.some((s) => s.slug === body.slug))
        return HttpResponse.json({ error: 'slug_taken' }, { status: 409 })
      const source = {
        id: uuid(world.seq++),
        slug: body.slug!,
        name: body.name!,
        secret: `whsec_${crypto.randomUUID().replaceAll('-', '')}`,
        createdAt: new Date(),
      }
      world.sources.push(source)
      return HttpResponse.json(source, { status: 201 })
    }),

    http.post(`${base}/sources/:id/rotate-secret`, ({ request, params }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const source = world.sources.find((s) => s.id === params.id)
      if (!source) return HttpResponse.json({ error: 'not_found' }, { status: 404 })
      source.secret = `whsec_${crypto.randomUUID().replaceAll('-', '')}`
      return HttpResponse.json(source)
    }),

    http.post(`${base}/destinations`, async ({ request }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const body = (await request.json()) as {
        sourceId?: string
        name?: string
        url?: string
        eventTypes?: string[]
      }
      const issues = [
        ...(!body.name ? [{ path: 'name', message: 'Give the destination a name' }] : []),
        ...(!body.url?.startsWith('https://')
          ? [{ path: 'url', message: 'URL must use https' }]
          : []),
        ...(/localhost|127\.0\.0\.1|169\.254\./.test(body.url ?? '')
          ? [{ path: 'url', message: 'URL must not point to a private address' }]
          : []),
      ]
      if (issues.length)
        return HttpResponse.json({ error: 'validation_failed', issues }, { status: 422 })
      if (!world.sources.some((s) => s.id === body.sourceId))
        return HttpResponse.json({ error: 'unknown_source' }, { status: 422 })
      const d = {
        id: uuid(world.seq++),
        sourceId: body.sourceId!,
        name: body.name!,
        url: body.url!,
        eventTypes: body.eventTypes ?? [],
        active: true,
        secret: `dest_${crypto.randomUUID().replaceAll('-', '')}`,
        createdAt: new Date(),
      }
      world.destinations.push(d)
      return HttpResponse.json(d, { status: 201 })
    }),

    http.patch(`${base}/destinations/:id`, async ({ request, params }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const d = world.destinations.find((x) => x.id === params.id)
      if (!d) return HttpResponse.json({ error: 'not_found' }, { status: 404 })
      Object.assign(d, (await request.json()) as object)
      return HttpResponse.json(publicDestination(d))
    }),

    http.delete(`${base}/destinations/:id`, ({ request, params }) => {
      const denied = unauthorized(request)
      if (denied) return denied
      const i = world.destinations.findIndex((x) => x.id === params.id)
      if (i < 0) return HttpResponse.json({ error: 'not_found' }, { status: 404 })
      world.destinations.splice(i, 1)
      world.deliveries = world.deliveries.filter((x) => x.destinationId !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}

/** The same aggregation webhook-relay does for GET /api/stats. */
export function stats(world: DemoWorld, now = Date.now()) {
  const since = now - 24 * 3_600_000
  const firstHour = Math.floor(now / 3_600_000) - 23
  const recent = world.deliveries.filter((d) => d.createdAt.getTime() >= since)
  const sourceById = new Map(world.sources.map((s) => [s.id, s]))

  const destinations = [...world.destinations]
    .sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        sourceById.get(a.sourceId)!.slug.localeCompare(sourceById.get(b.sourceId)!.slug),
    )
    .map((d) => {
      const hours = Array.from({ length: 24 }, (_, i) => ({
        hour: new Date((firstHour + i) * 3_600_000),
        succeeded: 0,
        retrying: 0,
        dead: 0,
      }))
      let succeeded = 0
      let failed = 0
      let lastDeliveredAt: Date | null = null
      for (const x of world.deliveries) {
        if (x.destinationId !== d.id) continue
        if (x.deliveredAt && (!lastDeliveredAt || x.deliveredAt > lastDeliveredAt))
          lastDeliveredAt = x.deliveredAt
        if (x.createdAt.getTime() < since) continue
        const cell = hours[Math.floor(x.createdAt.getTime() / 3_600_000) - firstHour]
        if (!cell) continue
        if (x.status === 'succeeded') {
          cell.succeeded++
          succeeded++
        } else if (x.status === 'dead') {
          cell.dead++
          failed++
        } else cell.retrying++
      }
      return {
        id: d.id,
        name: d.name,
        source: sourceById.get(d.sourceId)!.slug,
        url: d.url,
        active: d.active,
        hours,
        succeeded,
        failed,
        lastDeliveredAt,
      }
    })

  const eventById = new Map(world.events.map((e) => [e.id, e]))
  const failures = world.deliveries
    .filter((d) => d.status === 'retrying' || d.status === 'dead')
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 8)
    .map((d) => ({
      deliveryId: d.id,
      destination: world.destinations.find((x) => x.id === d.destinationId)!.name,
      eventType: eventById.get(d.eventId)!.type,
      externalId: eventById.get(d.eventId)!.externalId,
      status: d.status,
      attempts: d.attempts,
      lastError: d.lastError,
      updatedAt: d.updatedAt,
    }))

  return {
    generatedAt: new Date(now),
    totals: {
      received: world.events.filter((e) => e.receivedAt.getTime() >= since).length,
      succeeded: recent.filter((d) => d.status === 'succeeded').length,
      retrying: recent.filter((d) => d.status === 'retrying' || d.status === 'pending').length,
      dead: recent.filter((d) => d.status === 'dead').length,
    },
    sources: world.sources
      .map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        received: world.events.filter((e) => e.sourceId === s.id && e.receivedAt.getTime() >= since)
          .length,
      }))
      .sort((a, b) => a.slug.localeCompare(b.slug)),
    destinations,
    failures,
  }
}
