import { Link } from 'react-router'
import { useNow } from '@/shared/hooks/useNow'
import { buttonClass } from '@/shared/ui/button'
import { useCancelJob } from '../model/useCancelJob'
import { estimateRemainingMs, isActive, type JobRecord } from '../types'
import { JobProgressBar } from './JobProgressBar'
import { JobStatusBadge, jobStatusLabel } from './JobStatusBadge'

function formatRemaining(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000))
  return s < 60 ? `about ${s} s left` : `about ${Math.round(s / 60)} min left`
}

const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: 'numeric', month: 'short' })

export function JobRow({ job }: { job: JobRecord }) {
  const cancel = useCancelJob()
  const now = useNow(job.status === 'running' ? 1000 : null)
  const remaining = estimateRemainingMs(job, now)

  return (
    <li className="rounded-2xl border border-line/70 bg-surface p-4 sm:p-5" aria-label={`${job.label}, ${jobStatusLabel(job)}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="font-medium">{job.label}</p>
          <p className="mt-0.5 truncate text-sm text-muted">
            <Link to={`/products/${job.productId}`} className="hover:text-ink hover:underline">
              {job.productName}
            </Link>
            <span className="mx-1.5">·</span>
            <span className="font-mono text-xs">{job.id}</span>
          </p>
        </div>
        <JobStatusBadge job={job} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <JobProgressBar job={job} />
        <span className="w-10 shrink-0 text-right text-sm font-medium tabular-nums">{job.progress}%</span>
      </div>
      {remaining !== null && !job.cancelRequested && <p className="mt-1.5 text-xs text-muted">{formatRemaining(remaining)}</p>}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          Requested {timeFormat.format(new Date(job.createdAt))}
          {job.expired && ' · removed from server, last known state'}
          {job.status === 'failed' && ' · the render failed'}
        </span>
        {isActive(job) && (
          <button type="button" onClick={() => cancel(job)} disabled={job.cancelRequested} className={buttonClass('danger', 'sm')}>
            {job.cancelRequested ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </li>
  )
}
