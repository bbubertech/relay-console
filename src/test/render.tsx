import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/App'
import { demoConnection, type Connection } from '@/api/connection'
import { createQueryClient } from '@/app/query-client'
import { routeTree } from '@/app/router'

/** Render the whole app at a URL, connected to the demo API unless told otherwise. */
export function renderApp(url = '/', connection: Connection | null = demoConnection()) {
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  })
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  const user = userEvent.setup()
  const utils = render(
    <App
      queryClient={queryClient}
      router={router}
      initialConnection={connection}
      startDemo={async () => {}}
    />,
  )
  return { ...utils, user, router, queryClient }
}
