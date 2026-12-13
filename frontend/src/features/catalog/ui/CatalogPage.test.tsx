import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

describe('CatalogPage', () => {
  it('shows the first page of products with links to their detail page', async () => {
    renderApp('/')
    expect(await screen.findByText('150 products')).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Products' })
    const cards = within(list).getAllByRole('listitem')
    expect(cards.length).toBeGreaterThanOrEqual(10)
    expect(within(cards[0]).getByRole('link')).toHaveAttribute('href', '/products/ast_00000')
    expect(within(cards[0]).getByRole('img')).toHaveAttribute('loading', 'eager')
  })

  it('searches by name, restarting without a cursor, and syncs the URL', async () => {
    const requests: URLSearchParams[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/api/assets')) requests.push(new URL(request.url).searchParams)
    })
    const { router } = renderApp('/')
    await screen.findByText('150 products')

    await userEvent.type(screen.getByRole('searchbox', { name: /search products/i }), 'poster 0012')
    expect(await screen.findByText('1 product')).toBeInTheDocument()
    expect(screen.getByText('Stella poster 0012')).toBeInTheDocument()

    const last = requests.at(-1)!
    expect(last.get('q')).toBe('poster 0012')
    expect(last.has('cursor')).toBe(false)
    expect(router.state.location.search).toBe('?q=poster+0012')
    server.events.removeAllListeners()
  })

  it('shows an empty state and can reset the search', async () => {
    renderApp('/?q=zzz')
    expect(await screen.findByRole('heading', { name: /no products match “zzz”/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /reset search/i }))
    expect(await screen.findByText('150 products')).toBeInTheDocument()
  })

  it('shows an error with a retry', async () => {
    let fail = true
    server.use(
      http.get('*/api/assets', () =>
        fail
          ? HttpResponse.json({ error: { code: 'boom', message: 'Server unavailable' } }, { status: 503 })
          : HttpResponse.json({ items: [], next_cursor: null, total: 0 }),
      ),
    )
    renderApp('/')
    expect(await screen.findByText('Server unavailable', {}, { timeout: 5000 })).toBeInTheDocument()
    fail = false
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    await waitFor(() => expect(screen.queryByText('Server unavailable')).not.toBeInTheDocument())
  })
})
