import { screen } from '@testing-library/react'
import { renderApp } from '@/test/render'

describe('connecting', () => {
  it('checks the form before calling the relay', async () => {
    const { user } = renderApp('/', null)

    await user.click(screen.getByRole('button', { name: 'Connect' }))

    expect(screen.getByLabelText('Relay address')).toHaveAccessibleDescription(/full address/)
    expect(screen.getByLabelText('Admin token')).toHaveAccessibleDescription(
      /at least 32 characters/,
    )
  })

  it('opens the demo and remembers it for this tab', async () => {
    const { user } = renderApp('/', null)

    await user.click(screen.getByRole('button', { name: 'Use demo data' }))

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Service status')
    expect(screen.getByText('Disruption to Ledger.')).toBeInTheDocument()
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(sessionStorage.getItem('relay-console.connection')).toContain('"demo":true')
  })

  it('goes back to the connect screen on disconnect', async () => {
    const { user } = renderApp()
    await screen.findByRole('heading', { level: 1 })

    await user.click(screen.getByRole('button', { name: 'Disconnect' }))

    expect(screen.getByRole('button', { name: 'Use demo data' })).toBeInTheDocument()
  })
})
