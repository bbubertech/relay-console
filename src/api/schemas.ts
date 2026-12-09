import { z } from 'zod'

/*
 * The shapes webhook-relay's admin API returns. Every response is parsed, so a
 * relay running a different version fails loudly at the edge instead of showing
 * undefined in the middle of a table.
 */

const date = z.coerce.date()

export const deliveryStatus = z.enum(['pending', 'retrying', 'succeeded', 'dead'])
export type DeliveryStatus = z.infer<typeof deliveryStatus>

export const source = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  createdAt: date,
})
export type Source = z.infer<typeof source>

/** Only returned on create and rotate; the secret is never listed. */
export const sourceWithSecret = source.extend({ secret: z.string() })

export const destination = z.object({
  id: z.string(),
  sourceId: z.string(),
  name: z.string(),
  url: z.string(),
  eventTypes: z.array(z.string()),
  active: z.boolean(),
  createdAt: date,
})
export type Destination = z.infer<typeof destination>

export const destinationWithSecret = destination.extend({ secret: z.string() })

export const eventSummary = z.object({
  id: z.string(),
  sourceId: z.string(),
  externalId: z.string(),
  type: z.string(),
  receivedAt: date,
})
export type EventSummary = z.infer<typeof eventSummary>

export const eventPage = z.object({
  data: z.array(eventSummary),
  next: z.string().nullable(),
})
export type EventPage = z.infer<typeof eventPage>

export const delivery = z.object({
  id: z.string(),
  eventId: z.string(),
  destinationId: z.string(),
  status: deliveryStatus,
  attempts: z.number(),
  nextAttemptAt: date,
  lastStatusCode: z.number().nullable(),
  lastError: z.string().nullable(),
  deliveredAt: date.nullable(),
  updatedAt: date,
})
export type Delivery = z.infer<typeof delivery>

export const eventDetail = eventSummary.extend({
  payload: z.unknown(),
  headers: z.record(z.string(), z.string()),
  deliveries: z.array(delivery.extend({ destination: z.string() })),
})
export type EventDetail = z.infer<typeof eventDetail>

const hour = z.object({
  hour: date,
  succeeded: z.number(),
  retrying: z.number(),
  dead: z.number(),
})
export type HourCell = z.infer<typeof hour>

export const stats = z.object({
  generatedAt: date,
  totals: z.object({
    received: z.number(),
    succeeded: z.number(),
    retrying: z.number(),
    dead: z.number(),
  }),
  sources: z.array(
    z.object({ id: z.string(), slug: z.string(), name: z.string(), received: z.number() }),
  ),
  destinations: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      source: z.string(),
      url: z.string(),
      active: z.boolean(),
      hours: z.array(hour),
      succeeded: z.number(),
      failed: z.number(),
      lastDeliveredAt: date.nullable(),
    }),
  ),
  failures: z.array(
    z.object({
      deliveryId: z.string(),
      destination: z.string(),
      eventType: z.string(),
      externalId: z.string(),
      status: z.enum(['retrying', 'dead']),
      attempts: z.number(),
      lastError: z.string().nullable(),
      updatedAt: date,
    }),
  ),
})
export type Stats = z.infer<typeof stats>
export type DestinationStats = Stats['destinations'][number]

export const validationError = z.object({
  error: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
})
