import { Link } from 'react-router'
import { buttonClass } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/Spinner'
import { useToast } from '@/shared/ui/Toaster'
import { JobProgressBar, JobStatusBadge, useJobs, useRequestJob } from '@/features/jobs'

const JOB_LABEL = '4K turntable render'

/** `productName` is undefined while it is still loading; requests wait for it. */
export function RequestRenderPanel({ productId, productName }: { productId: string; productName?: string }) {
  const notify = useToast()
  const recent = useJobs()
    .filter((j) => j.productId === productId)
    .slice(0, 3)

  const { request, isPending, acceptedJobId } = useRequestJob({
    onAccepted: (jobId) =>
      notify({
        tone: 'success',
        title: 'Render request received',
        body: (
          <>
            Job <span className="font-mono">{jobId}</span> is queued.{' '}
            <Link to="/jobs" className="font-medium text-walnut underline">
              Track it
            </Link>
          </>
        ),
      }),
    onError: (err) => notify({ tone: 'error', title: 'Request not sent', body: err.message }),
  })

  return (
    <section aria-labelledby="render-heading" className="rounded-2xl border border-line/70 bg-surface p-5">
      <h2 id="render-heading" className="font-display text-lg">
        {JOB_LABEL}
      </h2>
      <p className="mt-1 text-sm text-muted">
        A studio-lit 360° video for listings and showrooms. Rendering runs in the background and takes about a minute.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={() => productName && request({ label: JOB_LABEL, productId, productName })}
          disabled={isPending || !productName}
          className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}
        >
          {isPending ? (
            <>
              <Spinner />
              Sending request…
            </>
          ) : (
            'Request render'
          )}
        </button>
        {recent.length === 0 && (
          <Link to="/jobs" className={buttonClass('ghost')}>
            View all jobs →
          </Link>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {isPending ? 'Sending render request' : acceptedJobId ? `Render job ${acceptedJobId} received` : ''}
      </p>

      {recent.length > 0 && (
        <div className="mt-5 border-t border-line/70 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Recent requests</h3>
            <Link to="/jobs" className={buttonClass('ghost')}>
              View all jobs →
            </Link>
          </div>
          <ul className="mt-3 flex flex-col gap-3">
            {recent.map((job) => (
              <li key={job.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-mono text-xs text-muted">{job.id}</span>
                  <JobStatusBadge job={job} />
                </div>
                <JobProgressBar job={job} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
