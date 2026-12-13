import { config } from '@/config'
import { isActive, isFinished, type JobRecord, type JobSnapshot, type NewJob } from '../types'

type Listener = () => void

const STORAGE_KEY = config.jobs.storageKey
const MAX_RECORDS = config.jobs.maxStoredJobs

/** Merges a server snapshot without ever moving a job backwards (stale responses, SSE vs poll races). */
export function mergeSnapshot(record: JobRecord, snap: JobSnapshot, now = Date.now()): JobRecord {
  if (isFinished(record.status)) return record
  return {
    ...record,
    status: snap.status,
    progress: Math.max(record.progress, snap.progress),
    createdAt: snap.created_at,
    updatedAt: now,
    startedAt: record.startedAt ?? (snap.status === 'running' ? now : undefined),
    cancelRequested: isFinished(snap.status) ? false : record.cancelRequested,
  }
}

/**
 * Client-side job list, persisted in localStorage and shared across tabs.
 * The API has no "list jobs" endpoint and forgets finished jobs, so this is the source of truth for the UI.
 */
export function createJobsStore(storage: Storage | undefined = globalThis.localStorage) {
  let jobs: JobRecord[] = load()
  const listeners = new Set<Listener>()

  function load(): JobRecord[] {
    try {
      const raw = storage?.getItem(STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  function commit(next: JobRecord[]) {
    jobs = next.slice(0, MAX_RECORDS)
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(jobs))
    } catch {
      // quota / private mode: keep in memory
    }
    listeners.forEach((l) => l())
  }

  function patch(id: string, fn: (r: JobRecord) => JobRecord) {
    let changed = false
    const next = jobs.map((r) => {
      if (r.id !== id) return r
      const updated = fn(r)
      if (updated !== r) changed = true
      return updated
    })
    if (changed) commit(next)
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    jobs = load()
    listeners.forEach((l) => l())
  }

  return {
    getSnapshot: () => jobs,
    get: (id: string) => jobs.find((r) => r.id === id),
    subscribe(listener: Listener) {
      listeners.add(listener)
      if (listeners.size === 1) globalThis.addEventListener?.('storage', onStorage)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) globalThis.removeEventListener?.('storage', onStorage)
      }
    },
    add(job: NewJob, now = Date.now()) {
      if (jobs.some((r) => r.id === job.id)) return
      commit([
        {
          ...job,
          status: 'queued',
          progress: 0,
          createdAt: new Date(now).toISOString(),
          updatedAt: now,
        },
        ...jobs,
      ])
    },
    applySnapshot(snap: JobSnapshot) {
      patch(snap.job_id, (r) => mergeSnapshot(r, snap))
    },
    markExpired(id: string) {
      patch(id, (r) => (r.expired ? r : { ...r, expired: true, cancelRequested: false }))
    },
    setCancelRequested(id: string, value: boolean) {
      patch(id, (r) => (r.cancelRequested === value ? r : { ...r, cancelRequested: value }))
    },
    remove(id: string) {
      commit(jobs.filter((r) => r.id !== id))
    },
    clearFinished() {
      commit(jobs.filter(isActive))
    },
  }
}

export type JobsStore = ReturnType<typeof createJobsStore>
