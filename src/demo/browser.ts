import { setupWorker } from 'msw/browser'
import { demoHandlers } from './handlers'

export async function startDemo(): Promise<void> {
  await setupWorker(...demoHandlers()).start({
    onUnhandledRequest: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
}
