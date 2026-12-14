import { useQuery } from '@tanstack/react-query'
import { Link, Outlet } from '@tanstack/react-router'
import { Activity, Inbox, LogOut, Route, Send, type LucideIcon } from 'lucide-react'
import { Toaster } from 'sonner'
import { statsQuery } from '@/api/queries'
import { cx } from '@/ui/cx'
import { CommandPalette } from './CommandPalette'
import { useConnection, useConnectionState } from './connection-context'
import { hostOf } from './format'

export const NAV: readonly {
  to: '/' | '/events' | '/deliveries' | '/routes'
  label: string
  icon: LucideIcon
}[] = [
  { to: '/', label: 'Status', icon: Activity },
  { to: '/events', label: 'Events', icon: Inbox },
  { to: '/deliveries', label: 'Deliveries', icon: Send },
  { to: '/routes', label: 'Routes', icon: Route },
]

export function Shell() {
  const connection = useConnection()
  const { disconnect } = useConnectionState()
  // The header lamp reflects whether the last poll of the relay worked.
  const { isError, isSuccess } = useQuery(statsQuery(connection))

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-sheet focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      {/* A signage bar: black, white lettering, the way platform signs read from afar. */}
      <header className="sticky top-0 z-30 bg-sign text-on-sign">
        <div className="mx-auto flex h-13 max-w-7xl items-stretch gap-2 px-3 sm:gap-6 sm:px-5">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 font-bold tracking-tight">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-6" />
            <span className="max-sm:sr-only">Relay console</span>
          </Link>
          <nav aria-label="Main" className="flex min-w-0 items-stretch overflow-x-auto">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === '/', includeSearch: false }}
                className={cx(
                  'relative flex shrink-0 items-center gap-2 px-3 text-sm font-semibold text-on-sign/70 transition-colors hover:text-on-sign',
                  'data-[status=active]:text-on-sign data-[status=active]:after:absolute data-[status=active]:after:inset-x-0 data-[status=active]:after:bottom-0 data-[status=active]:after:h-[3px] data-[status=active]:after:bg-on-sign',
                )}
              >
                <Icon aria-hidden className="size-4 max-sm:hidden" strokeWidth={2.25} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-4">
            <CommandPalette />
            <span className="hidden items-center gap-2 text-sm text-on-sign/80 lg:flex">
              <span
                aria-hidden
                className={cx(
                  'size-2 rounded-full',
                  isError ? 'bg-fail' : isSuccess ? 'bg-[#3ccf8e]' : 'bg-on-sign/40',
                )}
              />
              {isError
                ? 'Relay unreachable'
                : connection.demo
                  ? 'Demo data'
                  : hostOf(connection.baseUrl)}
            </span>
            <button
              type="button"
              onClick={disconnect}
              aria-label="Disconnect"
              title="Disconnect"
              className="flex size-9 items-center justify-center rounded-control text-on-sign/70 transition-colors hover:bg-on-sign/10 hover:text-on-sign"
            >
              <LogOut aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-5">
        <Outlet />
      </main>
      <Toaster
        position="bottom-right"
        toastOptions={{ className: '!rounded-control !border-0 !bg-sign !text-on-sign !font-sans' }}
      />
    </div>
  )
}
