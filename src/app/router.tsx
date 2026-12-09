import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { OverviewPage } from '@/routes/OverviewPage'
import { Shell } from './Shell'

const rootRoute = createRootRoute({ component: Shell })

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: OverviewPage,
})

export const routeTree = rootRoute.addChildren([overviewRoute])

export function createAppRouter() {
  return createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
