import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useToast } from '@/shared/ui/Toaster'
import type { JobStatus } from '../types'
import type { JobsStore } from './jobsStore'

/**
 * Tells the user when a job finishes on its own, whatever page they are on.
 * Cancellations are left out: the cancel action already confirms them.
 */
export function useJobCompletionToasts(store: JobsStore) {
  const notify = useToast()
  const seen = useRef<Map<string, JobStatus> | null>(null)

  useEffect(() => {
    const snapshot = () => new Map(store.getSnapshot().map((j) => [j.id, j.status]))
    seen.current = snapshot() // jobs that finished before this page load are not news
    return store.subscribe(() => {
      for (const job of store.getSnapshot()) {
        const before = seen.current?.get(job.id)
        if (before && before !== job.status && (job.status === 'done' || job.status === 'failed')) {
          const done = job.status === 'done'
          notify({
            tone: done ? 'success' : 'error',
            title: done ? 'Render completed' : 'Render failed',
            body: (
              <>
                {job.label} for {job.productName}.{' '}
                <Link to="/jobs" className="font-medium text-walnut underline">
                  View jobs
                </Link>
              </>
            ),
          })
        }
      }
      seen.current = snapshot()
    })
  }, [store, notify])
}
