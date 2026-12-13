import { http, HttpResponse } from 'msw/http'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { ApiError, request } from './http'

describe('request', () => {
  afterEach(() => vi.useRealTimers())

  it('maps the backend error envelope to ApiError', async () => {
    server.use(
      http.get('*/api/x', () =>
        HttpResponse.json({ error: { code: 'not_found', message: 'Nope' } }, { status: 404 }),
      ),
    )
    const err = await request('/api/x').catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 404, code: 'not_found', message: 'Nope' })
  })

  it('waits Retry-After and retries a 429', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    let calls = 0
    server.use(
      http.get('*/api/x', () =>
        ++calls === 1
          ? HttpResponse.json(
              { error: { code: 'rate_limited', message: 'slow down' } },
              { status: 429, headers: { 'Retry-After': '2' } },
            )
          : HttpResponse.json({ ok: true }),
      ),
    )
    const promise = request<{ ok: boolean }>('/api/x')
    await vi.waitFor(() => expect(calls).toBe(1))
    await vi.advanceTimersByTimeAsync(1999)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(promise).resolves.toEqual({ ok: true })
    expect(calls).toBe(2)
  })

  it('gives up on 429 when retries are disabled', async () => {
    server.use(
      http.get('*/api/x', () =>
        HttpResponse.json({ error: { code: 'rate_limited', message: 'x' } }, { status: 429, headers: { 'Retry-After': '7' } }),
      ),
    )
    await expect(request('/api/x', { rateLimitRetries: 0 })).rejects.toMatchObject({ status: 429, retryAfter: 7 })
  })
})
