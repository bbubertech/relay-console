import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { eventsSearch } from '@/events/search'
import { EventsPage } from '@/routes/EventsPage'
import { OverviewPage } from '@/routes/OverviewPage'
import { Shell } from './Shell'

const rootRoute = createRootRoute({ component: Shell })

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: OverviewPage,
})

const eventsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/events',
  validateSearch: (raw) => eventsSearch.parse(raw),
  component: EventsPage,
})

export const routeTree = rootRoute.addChildren([overviewRoute, eventsRoute])

export function createAppRouter() {
  return createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
