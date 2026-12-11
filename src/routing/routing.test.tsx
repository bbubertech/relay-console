import { screen, waitFor, within } from '@testing-library/react'
import { renderApp } from '@/test/render'
import { world } from '@/test/server'

describe('routes page', () => {
  it('groups destinations under their source', async () => {
    renderApp('/routes')
    const billing = await screen.findByRole('region', { name: 'Billing API' })
    expect(within(billing).getByRole('link', { name: 'Ledger' })).toBeInTheDocument()
    expect(within(billing).queryByRole('link', { name: 'Warehouse' })).not.toBeInTheDocument()
  })

  it('checks a new destination in the browser before asking the relay', async () => {
    const { user } = renderApp('/routes')
    await user.click(await screen.findByRole('button', { name: 'New destination' }))
    const dialog = await screen.findByRole('dialog')

    await user.type(within(dialog).getByLabelText('Name'), 'Billing archive')
    await user.type(within(dialog).getByLabelText('URL'), 'http://archive.example.com/in')
    await user.click(within(dialog).getByRole('button', { name: 'Add destination' }))

    expect(
      await within(dialog).findByText('The relay only sends to https addresses'),
    ).toBeInTheDocument()
    expect(world.destinations.some((d) => d.name === 'Billing archive')).toBe(false)
  })

  it('creates a destination and shows its secret once', async () => {
    const { user } = renderApp('/routes')
    await user.click(await screen.findByRole('button', { name: 'New destination' }))
    const dialog = await screen.findByRole('dialog')

    await user.type(within(dialog).getByLabelText('Name'), 'Billing archive')
    await user.type(within(dialog).getByLabelText('URL'), 'https://archive.example.com/in')
    await user.type(within(dialog).getByLabelText('Event types'), 'invoice.paid, invoice.voided')
    await user.click(within(dialog).getByRole('button', { name: 'Add destination' }))

    expect(await within(dialog).findByText(/will not show it again/)).toBeInTheDocument()
    const created = world.destinations.find((d) => d.name === 'Billing archive')!
    expect(created.eventTypes).toEqual(['invoice.paid', 'invoice.voided'])
    expect(within(dialog).getByText(created.secret)).toBeInTheDocument()
  })

  it('pauses a destination straight away', async () => {
    const { user } = renderApp('/routes')
    const crm = world.destinations.find((d) => d.name === 'CRM sync')!
    const region = await screen.findByRole('region', { name: 'Billing API' })
    const toggles = await within(region).findAllByRole('switch')

    await user.click(toggles[0]!)

    expect(toggles[0]).not.toBeChecked()
    await waitFor(() => expect(crm.active).toBe(false))
  })

  it('asks before rotating a secret', async () => {
    const { user } = renderApp('/routes')
    const billing = await screen.findByRole('region', { name: 'Billing API' })
    const before = world.sources.find((s) => s.slug === 'billing')!.secret

    await user.click(within(billing).getByRole('button', { name: 'Rotate secret' }))
    expect(world.sources.find((s) => s.slug === 'billing')!.secret).toBe(before)
    await user.click(within(billing).getByRole('button', { name: 'Rotate now' }))

    expect(await within(billing).findByText(/New webhook secret/)).toBeInTheDocument()
    expect(world.sources.find((s) => s.slug === 'billing')!.secret).not.toBe(before)
  })
})
