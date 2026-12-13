import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { createJob } from '../api'
import type { NewJob } from '../types'
import { useJobsStore } from './JobsProvider'

type JobRequest = Omit<NewJob, 'id'>

/**
 * Starts a backend job and tracks it. `isPending` stays true until the backend accepts (202),
 * and a second call while pending is ignored, even before React re-renders a disabled button.
 */
export function useRequestJob({ onAccepted, onError }: { onAccepted?: (jobId: string) => void; onError?: (err: Error) => void } = {}) {
  const store = useJobsStore()
  const inFlight = useRef(false)

  const mutation = useMutation({
    mutationFn: (req: JobRequest) => createJob(`${req.label} · ${req.productName}`),
    onSuccess: ({ job_id }, req) => {
      store.add({ id: job_id, ...req })
      onAccepted?.(job_id)
    },
    onError,
    onSettled: () => {
      inFlight.current = false
    },
  })

  return {
    request: (req: JobRequest) => {
      if (inFlight.current) return
      inFlight.current = true
      mutation.mutate(req)
    },
    isPending: mutation.isPending,
    acceptedJobId: mutation.data?.job_id,
  }
}
