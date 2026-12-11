import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { renderApp } from '@/test/render'
import { server, world } from '@/test/server'

describe('deliveries page', () => {
  it('opens on the deliveries that gave up', async () => {
    renderApp('/deliveries')
    const rows = await screen.findAllByRole('checkbox', { name: /Select delivery/ })
    expect(rows.length).toBe(world.deliveries.filter((d) => d.status === 'dead').length)
  })

  it('retries the selected deliveries and says how many went', async () => {
    const { user } = renderApp('/deliveries')
    const boxes = await screen.findAllByRole('checkbox', { name: /Select delivery/ })

    await user.click(boxes[0]!)
    await user.click(boxes[1]!)
    await user.click(screen.getByRole('button', { name: 'Retry 2 deliveries' }))

    expect(await screen.findByText('2 deliveries queued for another attempt.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox', { name: /Select delivery/ })).toHaveLength(
        boxes.length - 2,
      ),
    )
  })

  it('reports the ones the relay refused', async () => {
    const [first] = world.deliveries.filter((d) => d.status === 'dead')
    server.use(
      http.post(`*/demo/api/deliveries/${first!.id}/retry`, () =>
        HttpResponse.json({ error: 'not_retryable', status: 'succeeded' }, { status: 409 }),
      ),
    )
    const { user } = renderApp('/deliveries')
    await screen.findAllByRole('checkbox', { name: /Select delivery/ })

    await user.click(screen.getByRole('button', { name: /Retry all/ }))

    expect(await screen.findByText(/1 could not be retried/)).toBeInTheDocument()
  })

  it('filters by destination from the URL', async () => {
    const crm = world.destinations.find((d) => d.name === 'CRM sync')!
    renderApp(`/deliveries?status=succeeded&destination=${crm.id}`)
    const table = await screen.findByRole('table')
    const names = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((r) => within(r).getAllByRole('cell')[0]!.textContent)
    expect(names.every((n) => n?.startsWith('CRM sync'))).toBe(true)
  })
})
