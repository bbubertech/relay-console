import { setupServer } from 'msw/node'
import { demoHandlers } from '@/demo/handlers'
import { createWorld, type DemoWorld } from '@/demo/store'

export let world: DemoWorld = createWorld()
export const server = setupServer(...demoHandlers(world))

/** A fresh demo world for each test, so retries and edits do not leak between tests. */
export function resetWorld(): void {
  world = createWorld()
  server.resetHandlers(...demoHandlers(world))
}
