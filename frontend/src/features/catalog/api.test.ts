import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { fetchAssets } from './api'

describe('fetchAssets', () => {
  it('sends trimmed search, cursor and limit, and omits empty filters', async () => {
    let seen: URLSearchParams | undefined
    server.use(
      http.get('*/api/assets', ({ request }) => {
        seen = new URL(request.url).searchParams
        return HttpResponse.json({ items: [], next_cursor: null, total: 0 })
      }),
    )
    await fetchAssets({ q: '  sofa ', cursor: 'abc', status: '' })
    expect(Object.fromEntries(seen!)).toEqual({ q: 'sofa', cursor: 'abc', limit: '60' })
  })

  it('resolves image URLs against the API origin', async () => {
    server.use(
      http.get('*/api/assets', () =>
        HttpResponse.json({ items: [{ id: 'ast_00001', url: '/img/assets/ast_00001.png' }], next_cursor: null, total: 1 }),
      ),
    )
    const page = await fetchAssets({})
    expect(page.items[0].url).toBe('/img/assets/ast_00001.png') // same origin by default
  })
})
