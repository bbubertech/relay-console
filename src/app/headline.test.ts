import type { Stats } from '@/api/schemas'
import { headline } from './headline'

const base: Stats = {
  generatedAt: new Date(),
  totals: { received: 120, succeeded: 240, retrying: 0, dead: 0 },
  sources: [],
  destinations: [],
  failures: [],
}
const dest = (name: string, failed: number) => ({
  id: name,
  name,
  source: 'billing',
  url: 'https://x.test',
  active: true,
  hours: [],
  succeeded: 10,
  failed,
  lastDeliveredAt: null,
})

describe('headline', () => {
  it('says all is well when it is', () => {
    expect(headline(base)).toEqual({
      text: 'All 120 webhooks from the last 24 hours were delivered.',
      tone: 'ok',
    })
  })

  it('leads with deliveries that gave up and names the destination when it is the only one', () => {
    const stats = {
      ...base,
      totals: { ...base.totals, dead: 3 },
      destinations: [dest('CRM', 0), dest('Ledger', 3)],
    }
    expect(headline(stats)).toEqual({
      text: '3 deliveries gave up in the last 24 hours, all to Ledger.',
      tone: 'fail',
    })
  })

  it('does not blame one destination when failures are spread out', () => {
    const stats = {
      ...base,
      totals: { ...base.totals, dead: 3 },
      destinations: [dest('CRM', 1), dest('Ledger', 2)],
    }
    expect(headline(stats).text).toBe('3 deliveries gave up in the last 24 hours.')
  })

  it('mentions retries when nothing has given up', () => {
    expect(headline({ ...base, totals: { ...base.totals, retrying: 1 } }).text).toBe(
      '1 delivery is being retried.',
    )
  })

  it('notices a silent day', () => {
    expect(
      headline({ ...base, totals: { received: 0, succeeded: 0, retrying: 0, dead: 0 } }).tone,
    ).toBe('idle')
  })
})
