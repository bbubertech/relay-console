import type { Stats } from '@/api/schemas'
import { plural } from './format'

/**
 * The one sentence at the top of the overview. It names the worst thing that is
 * true right now, so on a bad day nobody has to read numbers to know it is a bad day.
 */
export function headline(stats: Stats): { text: string; tone: 'ok' | 'warn' | 'fail' | 'idle' } {
  const { received, dead, retrying } = stats.totals
  if (dead > 0) {
    const worst = [...stats.destinations].sort((a, b) => b.failed - a.failed)[0]
    const where = worst && worst.failed === dead ? `, all to ${worst.name}` : ''
    return {
      text: `${plural(dead, 'delivery', 'deliveries')} gave up in the last 24 hours${where}.`,
      tone: 'fail',
    }
  }
  if (retrying > 0) {
    return {
      text: `${plural(retrying, 'delivery is', 'deliveries are')} being retried.`,
      tone: 'warn',
    }
  }
  if (received === 0)
    return { text: 'No webhooks have arrived in the last 24 hours.', tone: 'idle' }
  return {
    text: `All ${plural(received, 'webhook', 'webhooks')} from the last 24 hours were delivered.`,
    tone: 'ok',
  }
}
