import { Link, Outlet } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { hostOf } from './format'
import { statsQuery } from '@/api/queries'
import { Signal } from '@/ui/Signal'
import { useConnection, useConnectionState } from './connection-context'

export const NAV = [{ to: '/', label: 'Overview' }] as const

export function Shell() {
  const connection = useConnection()
  const { disconnect } = useConnectionState()
  // The header lamp reflects whether the last poll of the relay worked.
  const { isError, isSuccess } = useQuery(statsQuery(connection))

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-ink focus:px-3 focus:py-2 focus:text-sheet"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-ground/90 backdrop-blur supports-[backdrop-filter]:bg-ground/75">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-5">
          <Link to="/" className="flex items-center gap-2.5 font-display font-semibold">
            <img src="/favicon.svg" alt="" className="size-6" />
            Relay console
          </Link>
          <nav aria-label="Main" className="flex h-full items-stretch gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === '/', includeSearch: false }}
                className="relative flex items-center px-3 text-sm text-ink-2 transition-colors hover:text-ink data-[status=active]:font-medium data-[status=active]:text-ink data-[status=active]:after:absolute data-[status=active]:after:inset-x-3 data-[status=active]:after:bottom-0 data-[status=active]:after:h-0.5 data-[status=active]:after:bg-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-sm text-muted sm:inline">
              {connection.demo ? 'Demo data' : hostOf(connection.baseUrl)}
            </span>
            <Signal
              outcome={isError ? 'fail' : isSuccess ? 'ok' : 'idle'}
              label={isError ? 'Unreachable' : isSuccess ? 'Connected' : 'Connecting'}
            />
            <button
              type="button"
              onClick={disconnect}
              className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Disconnect
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-5 pt-8 pb-20">
        <Outlet />
      </main>
    </div>
  )
}
