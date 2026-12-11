import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useConnection } from '@/app/connection-context'
import { request } from './client'
import { relayKeys } from './queries'
import {
  delivery,
  destination,
  destinationWithSecret,
  sourceWithSecret,
  type Delivery,
} from './schemas'

/**
 * Retry several deliveries at once. Rows flip to "pending" in the cache straight away,
 * so the list answers the click; each request then succeeds or fails on its own, and
 * a failure puts only that row back.
 */
export function useRetryDeliveries() {
  const c = useConnection()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(
        ids.map((id) => request(c, `/api/deliveries/${id}/retry`, delivery, { method: 'POST' })),
      )
      return {
        queued: results.filter((r) => r.status === 'fulfilled').length,
        failed: ids.filter((_, i) => results[i]!.status === 'rejected'),
      }
    },
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: relayKeys.deliveries(c) })
      const snapshot = qc.getQueriesData<Delivery[]>({ queryKey: relayKeys.deliveries(c) })
      const set = new Set(ids)
      qc.setQueriesData<Delivery[]>({ queryKey: relayKeys.deliveries(c) }, (rows) =>
        rows?.map((d) => (set.has(d.id) ? { ...d, status: 'pending', attempts: 0 } : d)),
      )
      return { snapshot }
    },
    onError: (_err, _ids, ctx) =>
      ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: relayKeys.deliveries(c) })
      void qc.invalidateQueries({ queryKey: relayKeys.stats(c) })
    },
  })
}

export function useCreateSource() {
  const c = useConnection()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { slug: string; name: string }) =>
      request(c, '/api/sources', sourceWithSecret, { method: 'POST', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: relayKeys.sources(c) })
      void qc.invalidateQueries({ queryKey: relayKeys.stats(c) })
    },
  })
}

export function useRotateSecret() {
  const c = useConnection()
  return useMutation({
    mutationFn: (id: string) =>
      request(c, `/api/sources/${id}/rotate-secret`, sourceWithSecret, { method: 'POST' }),
  })
}

export interface DestinationInput {
  sourceId: string
  name: string
  url: string
  eventTypes: string[]
}

export function useSaveDestination() {
  const c = useConnection()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: DestinationInput & { id?: string }) =>
      id
        ? request(c, `/api/destinations/${id}`, destination, {
            method: 'PATCH',
            body: { name: body.name, url: body.url, eventTypes: body.eventTypes },
          })
        : request(c, '/api/destinations', destinationWithSecret, { method: 'POST', body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: relayKeys.destinations(c) })
      void qc.invalidateQueries({ queryKey: relayKeys.stats(c) })
    },
  })
}

/** Pausing is optimistic: the switch moves at once and moves back if the relay refuses. */
export function useSetDestinationActive() {
  const c = useConnection()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      request(c, `/api/destinations/${id}`, destination, { method: 'PATCH', body: { active } }),
    onMutate: async ({ id, active }) => {
      await qc.cancelQueries({ queryKey: relayKeys.destinations(c) })
      const before = qc.getQueryData(relayKeys.destinations(c))
      qc.setQueryData(
        relayKeys.destinations(c),
        (rows: { id: string; active: boolean }[] | undefined) =>
          rows?.map((d) => (d.id === id ? { ...d, active } : d)),
      )
      return { before }
    },
    onError: (_e, _v, ctx) => qc.setQueryData(relayKeys.destinations(c), ctx?.before),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: relayKeys.destinations(c) })
      void qc.invalidateQueries({ queryKey: relayKeys.stats(c) })
    },
  })
}

export function useDeleteDestination() {
  const c = useConnection()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => request(c, `/api/destinations/${id}`, null, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: relayKeys.destinations(c) })
      void qc.invalidateQueries({ queryKey: relayKeys.stats(c) })
    },
  })
}
