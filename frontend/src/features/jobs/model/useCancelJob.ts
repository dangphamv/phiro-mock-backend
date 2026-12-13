import { isApiError } from '@/shared/api/http'
import { useToast } from '@/shared/ui/Toaster'
import { cancelJob } from '../api'
import type { JobRecord } from '../types'
import { useJobsStore } from './JobsProvider'

/** Cancels a job: marks it "cancelling" at once, then reports what the backend answered. */
export function useCancelJob() {
  const store = useJobsStore()
  const notify = useToast()

  return async function cancel(job: JobRecord) {
    store.setCancelRequested(job.id, true)
    try {
      const snap = await cancelJob(job.id)
      store.applySnapshot(snap)
      notify({
        tone: 'success',
        title: 'Cancellation received',
        body: `${job.label} for ${job.productName} was stopped at ${snap.progress}%.`,
      })
    } catch (err) {
      store.setCancelRequested(job.id, false)
      if (isApiError(err, 409)) {
        notify({ tone: 'info', title: 'Job already finished', body: 'It ended before the cancel request arrived.' })
      } else if (isApiError(err, 404)) {
        store.markExpired(job.id)
        notify({ tone: 'info', title: 'Job no longer on the server', body: 'It was removed after finishing.' })
      } else {
        notify({ tone: 'error', title: 'Could not cancel', body: err instanceof Error ? err.message : 'Please try again.' })
      }
    }
  }
}
