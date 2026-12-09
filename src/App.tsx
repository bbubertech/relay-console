import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { useState } from 'react'
import type { Connection } from './api/connection'
import { ConnectPage } from './app/ConnectPage'
import { ConnectionProvider, useConnectionState } from './app/connection-context'
import { createQueryClient } from './app/query-client'
import { createAppRouter } from './app/router'

const startBrowserDemo = () => import('./demo/browser').then((m) => m.startDemo())

function Gate({
  router,
  startDemo,
}: {
  router: ReturnType<typeof createAppRouter>
  startDemo: () => Promise<void>
}) {
  const { connection } = useConnectionState()
  // Remounting the router per relay drops any page state that belonged to the old one.
  return connection ? (
    <RouterProvider key={connection.baseUrl} router={router} />
  ) : (
    <ConnectPage startDemo={startDemo} />
  )
}

export function App({
  queryClient = createQueryClient(),
  router = createAppRouter(),
  initialConnection,
  startDemo = startBrowserDemo,
}: {
  queryClient?: QueryClient
  router?: ReturnType<typeof createAppRouter>
  initialConnection?: Connection | null
  /** Starts the mock API; tests already run one in Node. */
  startDemo?: () => Promise<void>
}) {
  const [client] = useState(queryClient)
  return (
    <QueryClientProvider client={client}>
      <ConnectionProvider {...(initialConnection !== undefined && { initial: initialConnection })}>
        <Gate router={router} startDemo={startDemo} />
      </ConnectionProvider>
    </QueryClientProvider>
  )
}
