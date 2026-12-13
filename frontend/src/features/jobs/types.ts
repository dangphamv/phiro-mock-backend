export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled'

/** A job as the API returns it (`GET /api/jobs/{id}` and each SSE `status` event). */
export interface JobSnapshot {
  job_id: string
  status: JobStatus
  progress: number
  created_at: string
  error: string | null
}

/** A job as the app keeps it: the last snapshot plus what the user asked for. */
export interface JobRecord {
  id: string
  label: string
  productId: string
  productName: string
  status: JobStatus
  progress: number
  createdAt: string
  updatedAt: number
  /** Client time when we first saw it running: basis of the remaining-time estimate. */
  startedAt?: number
  /** The backend purged the job (TTL or restart); we keep the last known state. */
  expired?: boolean
  cancelRequested?: boolean
}

export type NewJob = Pick<JobRecord, 'id' | 'label' | 'productId' | 'productName'>

const FINISHED: ReadonlySet<JobStatus> = new Set(['done', 'failed', 'cancelled'])

export const isFinished = (status: JobStatus) => FINISHED.has(status)

/** Still worth syncing: not finished, and the server still knows it. */
export const isActive = (job: JobRecord) => !isFinished(job.status) && !job.expired

/**
 * Remaining time from the observed progress rate, or null while there is too little signal.
 * Uses client time only, so server clock skew does not matter.
 */
export function estimateRemainingMs(job: JobRecord, now: number): number | null {
  if (job.status !== 'running' || !job.startedAt || job.progress < 3 || job.progress >= 100) return null
  const elapsed = now - job.startedAt
  return (elapsed * (100 - job.progress)) / job.progress
}

/** The server forgot a job we never saw finish: don't claim it still runs. */
export const isLost = (job: JobRecord) => !!job.expired && !isFinished(job.status)
