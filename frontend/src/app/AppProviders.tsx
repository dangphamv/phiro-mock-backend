import type { ReactNode } from 'react'
import { JobsProvider, type JobsStore, type JobSyncOptions } from '@/features/jobs'
import { ToastProvider } from '@/shared/ui/Toaster'

/**
 * Providers that live inside the router (toasts hold links) and for the whole session
 * (jobs keep syncing on every page). Tests inject a store and sync options.
 */
export function AppProviders({ children, jobsStore, jobSync }: { children: ReactNode; jobsStore?: JobsStore; jobSync?: JobSyncOptions }) {
  return (
    <ToastProvider>
      <JobsProvider store={jobsStore} syncOptions={jobSync}>
        {children}
      </JobsProvider>
    </ToastProvider>
  )
}
