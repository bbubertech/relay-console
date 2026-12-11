import { screen, waitFor } from '@testing-library/react'
import { renderApp } from '@/test/render'
import { world } from '@/test/server'

describe('command palette', () => {
  it('opens with Ctrl+K and jumps to a destination’s failures', async () => {
    const { user, router } = renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    await user.keyboard('{Control>}k{/Control}')
    await user.type(await screen.findByPlaceholderText(/Go to a page/), 'ledger')
    await user.click(await screen.findByRole('option', { name: /Ledger/ }))

    const ledger = world.destinations.find((d) => d.name === 'Ledger')!
    await waitFor(() => expect(router.state.location.pathname).toBe('/deliveries'))
    expect(router.state.location.search).toEqual({ destination: ledger.id, status: 'dead' })
  })

  it('jumps between pages with g and a letter', async () => {
    const { user, router } = renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    await user.keyboard('ge')

    await waitFor(() => expect(router.state.location.pathname).toBe('/events'))
  })

  it('leaves shortcuts alone while typing in a field', async () => {
    const { user, router } = renderApp('/routes')
    await user.click(await screen.findByRole('button', { name: 'New source' }))
    await user.type(await screen.findByLabelText('Name'), 'ge')

    expect(router.state.location.pathname).toBe('/routes')
  })
})
