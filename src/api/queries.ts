import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from './client'
import type { Connection } from './connection'
import {
  delivery,
  destination,
  eventDetail,
  eventPage,
  source,
  stats,
  type DeliveryStatus,
} from './schemas'

// Every key starts with the relay's address, so two relays never share a cache entry.
const key = (c: Connection, ...rest: unknown[]) => [c.baseUrl, ...rest] as const

export const statsQuery = (c: Connection) =>
  queryOptions({
    queryKey: key(c, 'stats'),
    queryFn: ({ signal }) => request(c, '/api/stats', stats, { signal }),
    refetchInterval: 15_000,
  })

export const sourcesQuery = (c: Connection) =>
  queryOptions({
    queryKey: key(c, 'sources'),
    queryFn: ({ signal }) => request(c, '/api/sources', z.array(source), { signal }),
    staleTime: 60_000,
  })

export interface EventFilters {
  source?: string
  type?: string
}

export const eventsQuery = (c: Connection, filters: EventFilters) =>
  infiniteQueryOptions({
    queryKey: key(c, 'events', filters),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const q = new URLSearchParams({ limit: '40' })
      if (filters.source) q.set('source', filters.source)
      if (filters.type) q.set('type', filters.type)
      if (pageParam) q.set('before', pageParam)
      return request(c, `/api/events?${q}`, eventPage, { signal })
    },
    getNextPageParam: (last) => last.next,
  })

export const eventQuery = (c: Connection, id: string) =>
  queryOptions({
    queryKey: key(c, 'event', id),
    queryFn: ({ signal }) =>
      request(c, `/api/events/${encodeURIComponent(id)}`, eventDetail, { signal }),
  })

export const destinationsQuery = (c: Connection) =>
  queryOptions({
    queryKey: key(c, 'destinations'),
    queryFn: ({ signal }) => request(c, '/api/destinations', z.array(destination), { signal }),
    staleTime: 30_000,
  })

export interface DeliveryFilters {
  status: DeliveryStatus
  destination?: string
}

export const deliveriesQuery = (c: Connection, filters: DeliveryFilters) =>
  queryOptions({
    queryKey: key(c, 'deliveries', filters),
    queryFn: ({ signal }) => {
      const q = new URLSearchParams({ status: filters.status, limit: '100' })
      if (filters.destination) q.set('destination', filters.destination)
      return request(c, `/api/deliveries?${q}`, z.array(delivery), { signal })
    },
    refetchInterval: 10_000,
  })

/** Keys to refresh after anything that changes deliveries or routes. */
export const relayKeys = {
  all: (c: Connection) => [c.baseUrl] as const,
  deliveries: (c: Connection) => key(c, 'deliveries'),
  destinations: (c: Connection) => key(c, 'destinations'),
  sources: (c: Connection) => key(c, 'sources'),
  stats: (c: Connection) => key(c, 'stats'),
}
