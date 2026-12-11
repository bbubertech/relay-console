import { Link, Outlet } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { hostOf } from './format'
import { statsQuery } from '@/api/queries'
import { Signal } from '@/ui/Signal'
import { CommandPalette } from './CommandPalette'
import { useConnection, useConnectionState } from './connection-context'

export const NAV = [
  { to: '/', label: 'Overview' },
  { to: '/events', label: 'Events' },
  { to: '/deliveries', label: 'Deliveries' },
  { to: '/routes', label: 'Routes' },
] as const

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
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-5">
          <Link to="/" className="flex items-center gap-2.5 font-display font-semibold">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-6" />
            <span className="max-sm:sr-only">Relay console</span>
          </Link>
          <nav
            aria-label="Main"
            className="-mx-1 flex h-full min-w-0 items-stretch gap-1 overflow-x-auto"
          >
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === '/', includeSearch: false }}
                className="relative flex shrink-0 items-center px-3 text-sm text-ink-2 transition-colors hover:text-ink data-[status=active]:font-medium data-[status=active]:text-ink data-[status=active]:after:absolute data-[status=active]:after:inset-x-3 data-[status=active]:after:bottom-0 data-[status=active]:after:h-0.5 data-[status=active]:after:bg-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-4">
            <CommandPalette />
            <span className="hidden text-sm text-muted sm:inline">
              {connection.demo ? 'Demo data' : hostOf(connection.baseUrl)}
            </span>
            <span className="max-sm:[&>span>span:last-child]:sr-only">
              <Signal
                outcome={isError ? 'fail' : isSuccess ? 'ok' : 'idle'}
                label={isError ? 'Unreachable' : isSuccess ? 'Connected' : 'Connecting'}
              />
            </span>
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
      <Toaster
        position="bottom-right"
        toastOptions={{
          className: '!rounded-control !border-line !bg-ink !text-sheet !font-sans',
        }}
      />
    </div>
  )
}
