import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { makeJob } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'
import { createJobsStore } from '../model/jobsStore'

function seed() {
  const store = createJobsStore(localStorage)
  for (const id of ['job_done', 'job_queued', 'job_run']) {
    store.add({ id, label: '4K turntable render', productId: 'ast_00042', productName: 'Stella poster 0042' })
  }
  store.applySnapshot(makeJob({ job_id: 'job_run', status: 'running', progress: 42 }))
  store.applySnapshot(makeJob({ job_id: 'job_done', status: 'done', progress: 100 }))
  return store
}

/** The jobs page is a lazy route: wait for its chunk before querying. */
async function openJobs(store?: ReturnType<typeof createJobsStore>) {
  const utils = renderApp('/jobs', store)
  await screen.findByRole('heading', { level: 1, name: 'Render jobs' })
  return utils
}

const row = (id: string) => screen.getByText(id).closest('li')!

describe('JobsPage', () => {
  it('shows each status with its progress', async () => {
    await openJobs(seed())
    expect(within(row('job_run')).getByText('In progress')).toBeInTheDocument()
    expect(within(row('job_run')).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42')
    expect(within(row('job_queued')).getByText('Queued')).toBeInTheDocument()
    expect(within(row('job_done')).getByText('Completed')).toBeInTheDocument()
    expect(within(row('job_done')).queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
  })

  it('cancels a job, confirms the request was received, and keeps the job listed', async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    server.use(
      http.post('*/api/jobs/:id/cancel', async ({ params }) => {
        await gate
        return HttpResponse.json(makeJob({ job_id: String(params.id), status: 'cancelled', progress: 43 }))
      }),
    )
    await openJobs(seed())

    await userEvent.click(within(row('job_run')).getByRole('button', { name: 'Cancel' }))
    expect(within(row('job_run')).getByRole('button', { name: 'Cancelling…' })).toBeDisabled()

    release()
    expect(await screen.findByText('Cancellation received')).toBeInTheDocument()
    expect(within(row('job_run')).getByText('Cancelled')).toBeInTheDocument()
    expect(within(row('job_run')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
  })

  it('explains when the job finished before the cancel arrived', async () => {
    server.use(
      http.post('*/api/jobs/:id/cancel', () =>
        HttpResponse.json({ error: { code: 'conflict', message: 'already done' } }, { status: 409 }),
      ),
    )
    await openJobs(seed())
    await userEvent.click(within(row('job_run')).getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText('Job already finished')).toBeInTheDocument()
  })

  it('filters by tab and clears only finished jobs', async () => {
    await openJobs(seed())
    await userEvent.click(screen.getByRole('button', { name: /^active/i }))
    expect(screen.queryByText('job_done')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^all/i }))
    await userEvent.click(screen.getByRole('button', { name: 'Clear finished' }))
    expect(screen.queryByText('job_done')).not.toBeInTheDocument()
    expect(screen.getByText('job_run')).toBeInTheDocument()
  })

  it('keeps a job the server forgot, without claiming it still runs', async () => {
    const store = seed()
    store.markExpired('job_run')
    await openJobs(store)
    expect(within(row('job_run')).getByText('Unknown')).toBeInTheDocument()
    expect(within(row('job_run')).getByText(/removed from server/)).toBeInTheDocument()
    expect(within(row('job_run')).queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
  })

  it('shows an empty state with a way back to the catalog', async () => {
    await openJobs()
    expect(screen.getByRole('heading', { name: 'No jobs yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse the catalog/i })).toHaveAttribute('href', '/')
  })
})

describe('completion notice', () => {
  it('tells the user when a job finishes while they are elsewhere', async () => {
    const store = seed()
    renderApp('/', store)
    await screen.findByText('150 products')
    act(() => store.applySnapshot(makeJob({ job_id: 'job_run', status: 'done', progress: 100 })))
    expect(await screen.findByText('Render completed')).toBeInTheDocument()
  })
})
