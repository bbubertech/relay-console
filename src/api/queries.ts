import { queryOptions } from '@tanstack/react-query'
import { request } from './client'
import type { Connection } from './connection'
import { stats } from './schemas'

// Every key starts with the relay's address, so two relays never share a cache entry.
const key = (c: Connection, ...rest: unknown[]) => [c.baseUrl, ...rest] as const

export const statsQuery = (c: Connection) =>
  queryOptions({
    queryKey: key(c, 'stats'),
    queryFn: ({ signal }) => request(c, '/api/stats', stats, { signal }),
    refetchInterval: 15_000,
  })
