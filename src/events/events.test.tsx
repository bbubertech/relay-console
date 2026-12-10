import { screen, waitFor, within } from '@testing-library/react'
import { renderApp } from '@/test/render'
import { world } from '@/test/server'

describe('events page', () => {
  it('lists events newest first and pages back with a cursor', async () => {
    const { user } = renderApp('/events')
    const table = await screen.findByRole('table')
    expect(
      within(table)
        .getAllByRole('row')
        .filter((r) => within(r).queryAllByRole('cell').length),
    ).toHaveLength(40)

    await user.click(screen.getByRole('button', { name: 'Load older events' }))

    await waitFor(() => expect(screen.getByText('80 shown')).toBeInTheDocument())
  })

  it('reads its filters from the URL', async () => {
    const billing = world.sources.find((s) => s.slug === 'billing')!
    renderApp(`/events?source=${billing.id}&type=invoice.paid`)

    const table = await screen.findByRole('table')
    const types = within(table)
      .getAllByRole('link')
      .map((a) => a.textContent)
    expect(new Set(types)).toEqual(new Set(['invoice.paid']))
  })

  it('writes a changed filter back to the URL', async () => {
    const { user, router } = renderApp('/events')
    await screen.findByRole('table')

    await user.click(screen.getByRole('button', { name: /Type/ }))
    await user.click(await screen.findByRole('option', { name: 'order.placed' }))

    await waitFor(() => expect(router.state.location.search).toEqual({ type: 'order.placed' }))
  })

  it('opens an event in a side panel with its deliveries and payload', async () => {
    const event = world.events.find((e) => e.type === 'invoice.paid')!
    const { user, router } = renderApp(`/events?event=${event.id}`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('heading', { name: 'invoice.paid' })).toBeInTheDocument()
    expect(within(dialog).getByText('CRM sync')).toBeInTheDocument()
    expect(
      within(dialog).getByText(`"${(event.payload as { invoice: string }).invoice}"`),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  it('says so when nothing matches', async () => {
    renderApp('/events?type=nothing.here')
    expect(await screen.findByText('No events match these filters.')).toBeInTheDocument()
  })
})
