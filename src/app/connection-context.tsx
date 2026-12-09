import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react'
import { loadConnection, saveConnection, type Connection } from '@/api/connection'

interface ConnectionState {
  connection: Connection | null
  connect: (connection: Connection) => void
  disconnect: () => void
}

const ConnectionContext = createContext<ConnectionState | null>(null)

export function ConnectionProvider({
  children,
  initial = loadConnection(),
}: {
  children: ReactNode
  initial?: Connection | null
}) {
  const queryClient = useQueryClient()
  const [connection, setConnection] = useState<Connection | null>(initial)

  const connect = useCallback((next: Connection) => {
    saveConnection(next)
    setConnection(next)
  }, [])

  const disconnect = useCallback(() => {
    saveConnection(null)
    // Nothing from the previous relay may leak into the next one.
    queryClient.clear()
    setConnection(null)
  }, [queryClient])

  const value = useMemo(
    () => ({ connection, connect, disconnect }),
    [connection, connect, disconnect],
  )
  return <ConnectionContext value={value}>{children}</ConnectionContext>
}

export function useConnectionState(): ConnectionState {
  const state = use(ConnectionContext)
  if (!state) throw new Error('useConnectionState needs a ConnectionProvider')
  return state
}

/** For screens that only render once connected. */
export function useConnection(): Connection {
  const { connection } = useConnectionState()
  if (!connection) throw new Error('Not connected')
  return connection
}
