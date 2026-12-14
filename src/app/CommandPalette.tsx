import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Command } from 'cmdk'
import { useEffect, useState } from 'react'
import { destinationsQuery, sourcesQuery } from '@/api/queries'
import { useConnection, useConnectionState } from './connection-context'

const PAGES = [
  { to: '/', label: 'Service status', keys: 'g s' },
  { to: '/events', label: 'Events', keys: 'g e' },
  { to: '/deliveries', label: 'Deliveries that gave up', keys: 'g d' },
  { to: '/routes', label: 'Routes', keys: 'g r' },
] as const

/**
 * ⌘K / Ctrl+K opens a palette to jump anywhere: pages, a destination's failures, a
 * source's events. "g" then a letter jumps to a page without opening it.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const connection = useConnection()
  const { disconnect } = useConnectionState()
  const destinations = useQuery({ ...destinationsQuery(connection), enabled: open })
  const sources = useQuery({ ...sourcesQuery(connection), enabled: open })

  useEffect(() => {
    let pendingG = 0
    const typing = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))

    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
        return
      }
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'g') {
        pendingG = Date.now()
        return
      }
      if (Date.now() - pendingG < 800) {
        const page = PAGES.find((p) => p.keys === `g ${e.key}`)
        if (page) {
          e.preventDefault()
          void navigate({ to: page.to })
        }
        pendingG = 0
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const go = (action: () => void) => {
    setOpen(false)
    action()
  }

  const item =
    'flex cursor-default items-center justify-between gap-4 rounded-[6px] px-3 py-2 text-sm data-[selected=true]:bg-ground'
  const group =
    'px-1 pb-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted'

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-8 items-center gap-2 rounded-control border border-on-sign/25 px-2.5 text-sm text-on-sign/80 transition-colors hover:border-on-sign/60 hover:text-on-sign md:inline-flex"
      >
        Jump to
        <kbd className="rounded-[2px] bg-on-sign/15 px-1.5 font-sans text-xs">⌘K</kbd>
      </button>
      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Jump to"
        overlayClassName="fixed inset-0 z-40 bg-ink/25 animate-[fade-in_150ms_ease-out]"
        contentClassName="fixed top-[14vh] left-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 overflow-hidden rounded-sheet border border-line bg-sheet shadow-[0_24px_60px_-24px_rgb(18_23_25/0.45)]"
      >
        <Command.Input
          placeholder="Go to a page, a destination or a source"
          className="h-12 w-full border-b border-line bg-transparent px-4 text-base outline-none placeholder:text-muted"
        />
        <Command.List className="max-h-[56vh] overflow-y-auto py-1">
          <Command.Empty className="px-4 py-6 text-sm text-muted">Nothing matches.</Command.Empty>
          <Command.Group heading="Pages" className={group}>
            {PAGES.map((p) => (
              <Command.Item
                key={p.to}
                className={item}
                onSelect={() => go(() => void navigate({ to: p.to }))}
              >
                {p.label}
                <kbd className="font-sans text-xs text-muted">{p.keys}</kbd>
              </Command.Item>
            ))}
          </Command.Group>
          {!!destinations.data?.length && (
            <Command.Group heading="Destinations" className={group}>
              {destinations.data.map((d) => (
                <Command.Item
                  key={d.id}
                  value={`destination ${d.name}`}
                  className={item}
                  onSelect={() =>
                    go(
                      () =>
                        void navigate({
                          to: '/deliveries',
                          search: { destination: d.id, status: 'dead' },
                        }),
                    )
                  }
                >
                  {d.name}
                  <span className="text-xs text-muted">{d.active ? 'failures' : 'paused'}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {!!sources.data?.length && (
            <Command.Group heading="Sources" className={group}>
              {sources.data.map((s) => (
                <Command.Item
                  key={s.id}
                  value={`source ${s.name} ${s.slug}`}
                  className={item}
                  onSelect={() =>
                    go(() => void navigate({ to: '/events', search: { source: s.id } }))
                  }
                >
                  {s.name}
                  <span className="text-xs text-muted">events</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          <Command.Group heading="Connection" className={group}>
            <Command.Item className={item} onSelect={() => go(disconnect)}>
              Disconnect from {connection.demo ? 'the demo' : 'this relay'}
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </>
  )
}
