import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { makeAssets, makeFrames } from './fixtures'

const ALL = makeAssets(150)
const PAGE = 60

/** Default handlers: an in-memory imitation of the mock backend's paging and search. */
export const handlers = [
  http.get('*/api/assets', ({ request }) => {
    const url = new URL(request.url)
    const q = url.searchParams.get('q')?.toLowerCase()
    const limit = Number(url.searchParams.get('limit') ?? PAGE)
    const offset = Number(url.searchParams.get('cursor') ?? 0)
    const matches = q ? ALL.filter((a) => a.name.toLowerCase().includes(q)) : ALL
    const end = offset + limit
    return HttpResponse.json({
      items: matches.slice(offset, end),
      next_cursor: end < matches.length ? String(end) : null,
      total: matches.length,
    })
  }),
  http.get('*/api/products/:id/frames', ({ params }) => HttpResponse.json(makeFrames(String(params.id)))),
]

export const server = setupServer(...handlers)
