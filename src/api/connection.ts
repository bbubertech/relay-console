/**
 * Where the console talks to, and with which token. Kept in sessionStorage so a
 * closed tab forgets the token; storage can be unavailable (private modes, embedded
 * frames), in which case the console simply asks again.
 */
export interface Connection {
  baseUrl: string
  token: string
  demo: boolean
}

const KEY = 'relay-console.connection'

/** The demo API is served by a Mock Service Worker under this path. */
export const DEMO_PATH = '/demo'
export const DEMO_TOKEN = 'demo-token-that-is-long-enough-for-the-relay'

export function demoConnection(origin = window.location.origin): Connection {
  return { baseUrl: origin + DEMO_PATH, token: DEMO_TOKEN, demo: true }
}

export function loadConnection(): Connection | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<Connection>
    if (typeof value.baseUrl !== 'string' || typeof value.token !== 'string') return null
    return { baseUrl: value.baseUrl, token: value.token, demo: value.demo === true }
  } catch {
    return null
  }
}

export function saveConnection(connection: Connection | null): void {
  try {
    if (connection) sessionStorage.setItem(KEY, JSON.stringify(connection))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Nothing to do: the console keeps working for this page load.
  }
}

/** "https://relay.example.com/" -> "https://relay.example.com" */
export function normaliseBaseUrl(input: string): string {
  return input.trim().replace(/\/+$/, '')
}
