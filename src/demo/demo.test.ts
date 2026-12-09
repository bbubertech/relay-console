import { stats } from './handlers'
import { createWorld } from './store'

describe('demo world', () => {
  const now = Date.UTC(2026, 11, 9, 15, 0)
  const world = createWorld(now)

  it('is the same every time for the same seed', () => {
    expect(createWorld(now).events.map((e) => e.externalId)).toEqual(
      world.events.map((e) => e.externalId),
    )
  })

  it('only delivers to active destinations that want the event type', () => {
    for (const d of world.deliveries) {
      const dest = world.destinations.find((x) => x.id === d.destinationId)!
      const event = world.events.find((e) => e.id === d.eventId)!
      expect(dest.active).toBe(true)
      if (dest.eventTypes.length) expect(dest.eventTypes).toContain(event.type)
    }
  })

  it('has an outage on the ledger and a quiet paused destination', () => {
    const s = stats(world, now)
    const ledger = s.destinations.find((d) => d.name === 'Ledger')!
    const paused = s.destinations.find((d) => d.name === 'Old analytics')!
    expect(ledger.failed).toBeGreaterThan(0)
    expect(paused.active).toBe(false)
    expect(paused.succeeded + paused.failed).toBe(0)
    expect(s.totals.received).toBe(world.events.length)
  })
})
