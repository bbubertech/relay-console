import { useState, type FormEvent } from 'react'
import { ApiError, request } from '@/api/client'
import { demoConnection, normaliseBaseUrl, type Connection } from '@/api/connection'
import { stats } from '@/api/schemas'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import { useConnectionState } from './connection-context'

type Errors = { url?: string; token?: string; form?: string }

export function ConnectPage({ startDemo }: { startDemo: () => Promise<void> }) {
  const { connect } = useConnectionState()
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState<'relay' | 'demo' | null>(null)

  async function tryConnect(candidate: Connection): Promise<Errors> {
    try {
      // The stats endpoint is cheap and needs the token, so it proves both at once.
      await request(candidate, '/api/stats', stats)
      connect(candidate)
      return {}
    } catch (err) {
      if (err instanceof ApiError && err.status === 401)
        return { token: 'The relay did not accept this token.' }
      if (err instanceof ApiError && err.status === 404)
        return { url: 'No admin API at this address. Is ADMIN_TOKEN set on the relay?' }
      if (err instanceof ApiError && err.status === 0)
        return {
          url: 'Could not reach the relay. Check the address and that it allows this origin.',
        }
      return { form: 'The relay answered with something the console does not understand.' }
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const next: Errors = {}
    if (!/^https?:\/\/.+/.test(url.trim()))
      next.url = 'Enter the full address, starting with https://'
    if (token.trim().length < 32) next.token = 'Admin tokens are at least 32 characters.'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy('relay')
    setErrors(
      await tryConnect({ baseUrl: normaliseBaseUrl(url), token: token.trim(), demo: false }),
    )
    setBusy(null)
  }

  async function useDemo() {
    setBusy('demo')
    await startDemo()
    setErrors(await tryConnect(demoConnection()))
    setBusy(null)
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-12 px-6 py-16 md:grid-cols-[1.1fr_1fr] md:gap-16">
      <div className="flex flex-col justify-center gap-5">
        <p className="font-display text-sm font-semibold">Relay console</p>
        <h1 className="font-display text-4xl leading-[1.04] font-semibold tracking-tight text-balance">
          See where your webhooks go, and where they get stuck.
        </h1>
        <p className="max-w-[44ch] text-lg text-ink-2">
          Connect to a running webhook-relay with its admin token, or look around with a day of demo
          traffic first.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-5 rounded-sheet border border-line bg-sheet p-6"
      >
        <Field
          label="Relay address"
          description="The URL the relay's API listens on."
          placeholder="https://relay.example.com"
          type="url"
          value={url}
          onChange={setUrl}
          error={errors.url}
          autoComplete="url"
        />
        <Field
          label="Admin token"
          description="ADMIN_TOKEN from the relay's environment. Kept for this tab only."
          type="password"
          value={token}
          onChange={setToken}
          error={errors.token}
          autoComplete="off"
        />
        {errors.form && (
          <p role="alert" className="text-sm text-fail">
            {errors.form}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" variant="primary" disabled={busy !== null}>
            {busy === 'relay' ? 'Connecting…' : 'Connect'}
          </Button>
          <span className="text-sm text-muted">or</span>
          <Button onClick={useDemo} disabled={busy !== null}>
            {busy === 'demo' ? 'Loading demo…' : 'Use demo data'}
          </Button>
        </div>
      </form>
    </main>
  )
}
