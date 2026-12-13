import { describe, expect, it, vi } from 'vitest'
import { makeJob } from '@/test/fixtures'
import { createJobsStore } from './jobsStore'

const newJob = { id: 'job_1', label: 'Render', productId: 'ast_00001', productName: 'Table' }

describe('jobsStore', () => {
  it('adds a queued job and persists it', () => {
    const store = createJobsStore(localStorage)
    store.add(newJob)
    expect(store.get('job_1')).toMatchObject({ status: 'queued', progress: 0 })
    expect(createJobsStore(localStorage).get('job_1')).toBeDefined()
  })

  it('notifies subscribers on change', () => {
    const store = createJobsStore(localStorage)
    const listener = vi.fn()
    store.subscribe(listener)
    store.add(newJob)
    store.applySnapshot(makeJob({ job_id: 'job_1', progress: 10 }))
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('never moves progress backwards or reopens a finished job', () => {
    const store = createJobsStore(localStorage)
    store.add(newJob)
    store.applySnapshot(makeJob({ job_id: 'job_1', progress: 50 }))
    store.applySnapshot(makeJob({ job_id: 'job_1', progress: 30 }))
    expect(store.get('job_1')!.progress).toBe(50)

    store.applySnapshot(makeJob({ job_id: 'job_1', status: 'cancelled', progress: 55 }))
    store.applySnapshot(makeJob({ job_id: 'job_1', status: 'running', progress: 60 }))
    expect(store.get('job_1')).toMatchObject({ status: 'cancelled', progress: 55 })
  })

  it('keeps finished and expired jobs until cleared', () => {
    const store = createJobsStore(localStorage)
    store.add(newJob)
    store.add({ ...newJob, id: 'job_2' })
    store.add({ ...newJob, id: 'job_3' })
    store.applySnapshot(makeJob({ job_id: 'job_1', status: 'done', progress: 100 }))
    store.markExpired('job_2')
    expect(store.getSnapshot()).toHaveLength(3)
    store.clearFinished()
    expect(store.getSnapshot().map((j) => j.id)).toEqual(['job_3'])
  })

  it('survives corrupt storage', () => {
    localStorage.setItem('phiro.jobs.v1', '{not json')
    expect(createJobsStore(localStorage).getSnapshot()).toEqual([])
  })
})

describe('remaining time', () => {
  it('records when a job starts running and estimates from the progress rate', async () => {
    const { estimateRemainingMs } = await import('../types')
    const store = createJobsStore(localStorage)
    store.add(newJob)
    store.applySnapshot(makeJob({ job_id: 'job_1', status: 'queued', progress: 0 }))
    expect(store.get('job_1')!.startedAt).toBeUndefined()
    store.applySnapshot(makeJob({ job_id: 'job_1', status: 'running', progress: 1 }))
    const startedAt = store.get('job_1')!.startedAt!
    expect(startedAt).toBeGreaterThan(0)

    const job = { ...store.get('job_1')!, progress: 25 }
    expect(estimateRemainingMs(job, startedAt + 10_000)).toBe(30_000)
    expect(estimateRemainingMs({ ...job, progress: 1 }, startedAt + 1000)).toBeNull() // too little signal
  })
})
