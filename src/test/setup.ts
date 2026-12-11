import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { resetWorld, server } from './server'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
  // jsdom has no layout; the router calls this for scroll restoration.
  window.scrollTo = () => {}
  // cmdk measures its list and scrolls the active item into view.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView ??= function () {}
})
beforeEach(() => {
  resetWorld()
  sessionStorage.clear()
})
afterEach(() => cleanup())
afterAll(() => server.close())
