import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/http'
import { makeJob } from '@/test/fixtures'
import { createJobSync } from './jobSync'
import { createJobsStore } from './jobsStore'

class FakeEventSource {
  static instances: FakeEventSource[] = []
  listeners = new Map<string, (e: MessageEvent) => void>()
  onerror: (() => void) | null = null
  closed = false
  url: string
  constructor(url: string) {
    this.url = url
    FakeEventSource.instances.push(this)
  }
  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    this.listeners.set(type, fn)
  }
  close() {
    this.closed = true
  }
  emit(data: object) {
    this.listeners.get('status')?.(new MessageEvent('status', { data: JSON.stringify(data) }))
  }
  static open() {
    return FakeEventSource.instances.filter((s) => !s.closed)
  }
}

const addJobs = (store: ReturnType<typeof createJobsStore>, ids: string[]) =>
  ids.forEach((id) => store.add({ id, label: id, productId: 'ast_00001', productName: 'Table' }))

describe('jobSync', () => {
  beforeEach(() => {
    FakeEventSource.instances = []
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('streams at most maxStreams jobs and polls the rest round-robin', async () => {
    const store = createJobsStore(localStorage)
    addJobs(store, ['job_a', 'job_b', 'job_c', 'job_d'])
    const fetchJobImpl = vi.fn(async (id: string) => makeJob({ job_id: id, progress: 5 }))
    const sync = createJobSync(store, {
      maxStreams: 2,
      pollGapMs: 1000,
      EventSourceImpl: FakeEventSource as unknown as typeof EventSource,
      fetchJobImpl,
    })
    sync.start()

    expect(sync.streamIds()).toEqual(['job_a', 'job_b'])
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(fetchJobImpl.mock.calls.map((c) => c[0]).sort()).toEqual(['job_c', 'job_d'])
    sync.stop()
  })

  it('closes a stream on a finished event and gives the slot to the next job', () => {
    const store = createJobsStore(localStorage)
    addJobs(store, ['job_a', 'job_b'])
    const sync = createJobSync(store, {
      maxStreams: 1,
      EventSourceImpl: FakeEventSource as unknown as typeof EventSource,
      fetchJobImpl: vi.fn(),
    })
    sync.start()
    const [first] = FakeEventSource.instances
    first.emit(makeJob({ job_id: 'job_a', status: 'done', progress: 100 }))

    expect(first.closed).toBe(true)
    expect(store.get('job_a')).toMatchObject({ status: 'done', progress: 100 })
    expect(sync.streamIds()).toEqual(['job_b'])
    sync.stop()
  })

  it('marks a job expired when the backend no longer knows it', async () => {
    const store = createJobsStore(localStorage)
    addJobs(store, ['job_gone'])
    const sync = createJobSync(store, {
      EventSourceImpl: FakeEventSource as unknown as typeof EventSource,
      fetchJobImpl: vi.fn(async () => {
        throw new ApiError(404, 'not_found', 'gone')
      }),
    })
    sync.start()
    FakeEventSource.instances[0].onerror?.()
    await vi.waitFor(() => expect(store.get('job_gone')?.expired).toBe(true))
    expect(FakeEventSource.open()).toHaveLength(0)
    sync.stop()
  })

  it('stops everything on stop()', () => {
    const store = createJobsStore(localStorage)
    addJobs(store, ['job_a'])
    const sync = createJobSync(store, {
      EventSourceImpl: FakeEventSource as unknown as typeof EventSource,
      fetchJobImpl: vi.fn(),
    })
    sync.start()
    sync.stop()
    expect(FakeEventSource.open()).toHaveLength(0)
  })
})
