import { isLost, type JobRecord, type JobStatus } from '../types'

export const STATUS_LABEL: Record<JobStatus, string> = {
  queued: 'Queued',
  running: 'In progress',
  done: 'Completed',
  cancelled: 'Cancelled',
  failed: 'Failed',
}

const BADGE: Record<JobStatus, string> = {
  queued: 'bg-sand text-muted',
  running: 'bg-walnut-50 text-walnut',
  done: 'bg-sage-50 text-sage',
  cancelled: 'bg-line/60 text-muted',
  failed: 'bg-clay-50 text-clay',
}

export function jobStatusLabel(job: JobRecord): string {
  if (isLost(job)) return 'Unknown'
  if (job.cancelRequested) return 'Cancelling…'
  return STATUS_LABEL[job.status]
}

export function JobStatusBadge({ job }: { job: JobRecord }) {
  const lost = isLost(job)
  const live = job.status === 'running' && !job.cancelRequested && !lost
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${lost ? BADGE.cancelled : BADGE[job.status]}`}>
      {live && (
        <span className="relative flex size-1.5" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-walnut opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-walnut" />
        </span>
      )}
      {jobStatusLabel(job)}
    </span>
  )
}
