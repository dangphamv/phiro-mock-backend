import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

describe('ProductPage', () => {
  it('finds the product on a direct visit and shows the 360° viewer', async () => {
    renderApp('/products/ast_00042')
    expect(await screen.findByRole('heading', { name: 'Stella poster 0042' })).toBeInTheDocument()
    expect(await screen.findByRole('application', { name: /rotated 0°/ })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /rotation angle/i })).toHaveAttribute('max', '35')
  })

  it('rotates with the arrow keys and the slider', async () => {
    renderApp('/products/ast_00042')
    const viewer = await screen.findByRole('application', { name: /rotated 0°/ })
    viewer.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(viewer).toHaveAccessibleName(/rotated 20°/)
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(viewer).toHaveAccessibleName(/rotated 350°/)
  })

  it('falls back to the id as the heading when the name lookup finds nothing', async () => {
    server.use(http.get('*/api/assets', () => HttpResponse.json({ items: [], next_cursor: null, total: 0 })))
    renderApp('/products/ast_00042')
    expect(await screen.findByRole('heading', { level: 1, name: 'ast_00042' })).toBeInTheDocument()
  })

  it('shows a not-found page for an unknown product', async () => {
    server.use(
      http.get('*/api/products/:id/frames', () =>
        HttpResponse.json({ error: { code: 'not_found', message: 'nope' } }, { status: 404 }),
      ),
    )
    renderApp('/products/ast_99999')
    expect(await screen.findByRole('heading', { name: /product not found/i })).toBeInTheDocument()
  })

  it('disables the render button until the backend accepts the job, then confirms it', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    let posted = 0
    server.use(
      http.post('*/api/jobs', async () => {
        posted++
        await gate
        return HttpResponse.json({ job_id: 'job_new123' }, { status: 202 })
      }),
    )
    const { store } = renderApp('/products/ast_00042')
    await screen.findByRole('heading', { level: 1, name: 'Stella poster 0042' })
    const button = screen.getByRole('button', { name: 'Request render' })

    await userEvent.click(button)
    const pending = screen.getByRole('button', { name: /sending request/i })
    expect(pending).toBeDisabled()
    await userEvent.click(pending)
    expect(posted).toBe(1)

    release()
    expect(await screen.findByText('Render request received')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Track it' })).toHaveAttribute('href', '/jobs')
    expect(await screen.findByRole('button', { name: 'Request render' })).toBeEnabled()
    expect(store.get('job_new123')).toMatchObject({ status: 'queued', productId: 'ast_00042', productName: 'Stella poster 0042' })
  })

  it('waits for the product name before a render can be requested', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    server.use(
      http.get('*/api/assets', async () => {
        await gate
        return HttpResponse.json({ items: [], next_cursor: null, total: 0 })
      }),
    )
    renderApp('/products/ast_00042')
    expect(await screen.findByRole('button', { name: 'Request render' })).toBeDisabled()
    release()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Request render' })).toBeEnabled())
  })

  it('re-enables the button and explains when the request fails', async () => {
    server.use(
      http.post('*/api/jobs', async () => {
        await delay(10)
        return HttpResponse.json({ error: { code: 'validation_error', message: 'Bad label' } }, { status: 422 })
      }),
    )
    renderApp('/products/ast_00042')
    await screen.findByRole('heading', { level: 1, name: 'Stella poster 0042' })
    await userEvent.click(screen.getByRole('button', { name: 'Request render' }))
    expect(await screen.findByText('Request not sent')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Request render' })).toBeEnabled())
  })
})
