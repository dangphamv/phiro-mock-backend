import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { createJobSync, type JobSyncOptions } from './jobSync'
import type { JobRecord } from '../types'
import { createJobsStore, type JobsStore } from './jobsStore'
import { useJobCompletionToasts } from './useJobCompletionToasts'

const JobsContext = createContext<JobsStore | null>(null)

export function JobsProvider({
  children,
  store: givenStore,
  syncOptions,
}: {
  children: ReactNode
  store?: JobsStore
  syncOptions?: JobSyncOptions
}) {
  const store = useMemo(() => givenStore ?? createJobsStore(), [givenStore])

  useJobCompletionToasts(store)

  useEffect(() => {
    const sync = createJobSync(store, syncOptions)
    sync.start()
    return () => sync.stop()
  }, [store, syncOptions])

  return <JobsContext.Provider value={store}>{children}</JobsContext.Provider>
}

export function useJobsStore(): JobsStore {
  const store = useContext(JobsContext)
  if (!store) throw new Error('useJobsStore must be used inside <JobsProvider>')
  return store
}

export function useJobs(): JobRecord[] {
  const store = useJobsStore()
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
