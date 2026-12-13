import type { JobRecord, JobStatus } from '../types'

const BAR: Record<JobStatus, string> = {
  queued: 'bg-muted/40',
  running: 'bg-walnut',
  done: 'bg-sage',
  cancelled: 'bg-muted/50',
  failed: 'bg-clay',
}

export function JobProgressBar({ job }: { job: JobRecord }) {
  const indeterminate = job.status === 'queued' && !job.expired
  return (
    <div
      role="progressbar"
      aria-label={`${job.label} progress`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : job.progress}
      aria-valuetext={indeterminate ? 'Waiting in queue' : `${job.progress}%`}
      className="relative h-2 w-full overflow-hidden rounded-full bg-sand"
    >
      {indeterminate ? (
        <div className="skeleton absolute inset-0" />
      ) : (
        <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${BAR[job.status]}`} style={{ width: `${job.progress}%` }} />
      )}
    </div>
  )
}
