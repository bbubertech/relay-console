import type { z } from 'zod'
import type { Connection } from './connection'
import { validationError } from './schemas'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly issues: { path: string; message: string }[] = [],
  ) {
    super(`${status} ${code}`)
    this.name = 'ApiError'
  }

  /** Validation messages keyed by field, for forms. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries(this.issues.map((i) => [i.path, i.message]))
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/**
 * One typed request to the relay's admin API. The response is parsed with the given
 * schema; a 204 returns undefined. Network failures surface as ApiError(0, 'network').
 */
export async function request<S extends z.ZodType>(
  connection: Connection,
  path: string,
  schema: S | null,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<z.infer<S>> {
  let res: Response
  try {
    res = await fetch(connection.baseUrl + path, {
      method,
      signal,
      headers: {
        authorization: `Bearer ${connection.token}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'network')
  }

  if (!res.ok) {
    const parsed = validationError.safeParse(await res.json().catch(() => ({})))
    throw new ApiError(
      res.status,
      parsed.success ? parsed.data.error : `http_${res.status}`,
      parsed.success ? parsed.data.issues : [],
    )
  }
  if (res.status === 204 || schema === null) return undefined as z.infer<S>
  return schema.parse(await res.json())
}
