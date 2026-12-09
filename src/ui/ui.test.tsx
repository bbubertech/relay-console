import { render, screen } from '@testing-library/react'
import { Button } from './Button'
import { cx } from './cx'
import { Signal } from './Signal'

describe('Signal', () => {
  it('always says what the colour means', () => {
    render(<Signal outcome="fail" />)
    expect(screen.getByText('Failing')).toBeVisible()
  })

  it('keeps the word for screen readers when hidden', () => {
    render(<Signal outcome="ok" label="CRM sync is delivering" hideLabel />)
    expect(screen.getByText('CRM sync is delivering')).toHaveClass('sr-only')
  })
})

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Retry</Button>)
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveAttribute('type', 'button')
  })
})

describe('cx', () => {
  it('drops falsy parts', () => {
    expect(cx('a', false, null, undefined, 'b')).toBe('a b')
  })
})
