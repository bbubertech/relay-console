import { http, HttpResponse } from 'msw'
import { z } from 'zod'
import { server } from '@/test/server'
import { ApiError, request } from './client'
import { demoConnection, normaliseBaseUrl } from './connection'
import { stats } from './schemas'

const relay = { baseUrl: 'https://relay.test', token: 't', demo: false }

describe('request', () => {
  it('parses the response and turns ISO strings into dates', async () => {
    const data = await request(demoConnection(), '/api/stats', stats)
    expect(data.generatedAt).toBeInstanceOf(Date)
    expect(data.destinations[0]!.hours).toHaveLength(24)
  })

  it('sends the token as a bearer header', async () => {
    let seen: string | null = null
    server.use(
      http.get('https://relay.test/api/ping', ({ request: r }) => {
        seen = r.headers.get('authorization')
        return HttpResponse.json({ ok: true })
      }),
    )
    await request(relay, '/api/ping', z.object({ ok: z.boolean() }))
    expect(seen).toBe('Bearer t')
  })

  it('keeps validation issues from the relay', async () => {
    server.use(
      http.post('https://relay.test/api/sources', () =>
        HttpResponse.json(
          { error: 'validation_failed', issues: [{ path: 'slug', message: 'bad' }] },
          { status: 422 },
        ),
      ),
    )
    const err = (await request(relay, '/api/sources', null, { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    )) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(422)
    expect(err.fieldErrors).toEqual({ slug: 'bad' })
  })

  it('reports an unreachable relay as status 0', async () => {
    server.use(http.get('https://relay.test/api/stats', () => HttpResponse.error()))
    await expect(request(relay, '/api/stats', stats)).rejects.toMatchObject({
      status: 0,
      code: 'network',
    })
  })

  it('refuses a response in an unexpected shape', async () => {
    server.use(
      http.get('https://relay.test/api/stats', () => HttpResponse.json({ totals: 'many' })),
    )
    await expect(request(relay, '/api/stats', stats)).rejects.toBeInstanceOf(z.ZodError)
  })
})

describe('normaliseBaseUrl', () => {
  it('drops spaces and trailing slashes', () => {
    expect(normaliseBaseUrl(' https://relay.example.com// ')).toBe('https://relay.example.com')
  })
})
