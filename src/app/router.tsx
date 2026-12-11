import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { deliveriesSearch } from '@/deliveries/search'
import { eventsSearch } from '@/events/search'
import { DeliveriesPage } from '@/routes/DeliveriesPage'
import { EventsPage } from '@/routes/EventsPage'
import { OverviewPage } from '@/routes/OverviewPage'
import { RoutingPage } from '@/routes/RoutingPage'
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

const deliveriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deliveries',
  validateSearch: (raw) => deliveriesSearch.parse(raw),
  component: DeliveriesPage,
})

const routingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/routes',
  component: RoutingPage,
})

export const routeTree = rootRoute.addChildren([
  overviewRoute,
  eventsRoute,
  deliveriesRoute,
  routingRoute,
])

export function createAppRouter() {
  return createRouter({
    routeTree,
    basepath: import.meta.env.BASE_URL,
    defaultPreload: 'intent',
    scrollRestoration: true,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
