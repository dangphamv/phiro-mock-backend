import { config } from '@/config'
import { isApiError } from '@/shared/api/http'
import { fetchJob, jobEventsUrl } from '../api'
import { isActive, isFinished, type JobSnapshot } from '../types'
import type { JobsStore } from './jobsStore'

export interface JobSyncOptions {
  /** Live SSE streams kept open at once (see `config.jobs.maxStreams`). */
  maxStreams?: number
  /** Gap between two round-robin polls of the jobs that have no stream. */
  pollGapMs?: number
  /** Wait before reopening a stream that failed. */
  reconnectMs?: number
  EventSourceImpl?: typeof EventSource
  fetchJobImpl?: typeof fetchJob
}

interface Stream {
  source: EventSource
}

/**
 * Keeps every active job in the store up to date.
 * The oldest active jobs get an SSE stream; the rest are polled one at a time.
 */
export function createJobSync(store: JobsStore, opts: JobSyncOptions = {}) {
  const {
    maxStreams = config.jobs.maxStreams,
    pollGapMs = config.jobs.pollGapMs,
    reconnectMs = config.jobs.reconnectMs,
    EventSourceImpl = globalThis.EventSource,
    fetchJobImpl = fetchJob,
  } = opts

  const streams = new Map<string, Stream>()
  const backoffUntil = new Map<string, number>()
  let pollTimer: ReturnType<typeof setTimeout> | undefined
  let pollCursor = 0
  let polling = false
  let stopped = true
  let unsubscribe: (() => void) | undefined

  const activeIds = () =>
    store
      .getSnapshot()
      .filter(isActive)
      .map((r) => r.id)
      .reverse() // oldest first: they finish first and free their stream slot

  async function refresh(id: string) {
    try {
      store.applySnapshot(await fetchJobImpl(id))
    } catch (err) {
      if (isApiError(err, 404)) store.markExpired(id)
      else if (isApiError(err, 429)) backoffUntil.set(id, Date.now() + (err.retryAfter ?? 5) * 1000)
    }
  }

  function closeStream(id: string) {
    streams.get(id)?.source.close()
    streams.delete(id)
  }

  function openStream(id: string) {
    if (!EventSourceImpl) return
    const source = new EventSourceImpl(jobEventsUrl(id))
    source.addEventListener('status', (event) => {
      const snap = JSON.parse((event as MessageEvent<string>).data) as JobSnapshot
      store.applySnapshot(snap)
      if (isFinished(snap.status)) closeStream(id)
    })
    source.onerror = () => {
      // EventSource would reconnect forever (also on 404/429). Take over: close, ask once, retry later.
      closeStream(id)
      backoffUntil.set(id, Date.now() + reconnectMs)
      void refresh(id).finally(reconcile)
    }
    streams.set(id, { source })
  }

  function reconcile() {
    if (stopped) return
    const active = activeIds()
    const activeSet = new Set(active)
    for (const id of streams.keys()) if (!activeSet.has(id)) closeStream(id)

    const now = Date.now()
    for (const id of active) {
      if (streams.size >= maxStreams) break
      if (streams.has(id) || (backoffUntil.get(id) ?? 0) > now) continue
      openStream(id)
    }
    schedulePoll()
  }

  function schedulePoll() {
    if (pollTimer || stopped) return
    if (!activeIds().some((id) => !streams.has(id))) return
    pollTimer = setTimeout(pollOne, pollGapMs)
  }

  async function pollOne() {
    pollTimer = undefined
    if (stopped || polling) return
    const now = Date.now()
    const candidates = activeIds().filter((id) => !streams.has(id) && (backoffUntil.get(id) ?? 0) <= now)
    if (candidates.length) {
      polling = true
      const id = candidates[pollCursor++ % candidates.length]
      await refresh(id)
      polling = false
    }
    reconcile()
  }

  return {
    start() {
      if (!stopped) return
      stopped = false
      unsubscribe = store.subscribe(reconcile)
      reconcile()
    },
    stop() {
      stopped = true
      unsubscribe?.()
      clearTimeout(pollTimer)
      pollTimer = undefined
      for (const id of [...streams.keys()]) closeStream(id)
    },
    /** For tests and diagnostics. */
    streamIds: () => [...streams.keys()],
  }
}
