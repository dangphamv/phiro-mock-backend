import { useState } from 'react'
import { Link } from 'react-router'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { buttonClass } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { useJobs, useJobsStore } from '../model/JobsProvider'
import { isActive } from '../types'
import { JobRow } from './JobRow'

type Filter = 'all' | 'active' | 'finished'

export function JobsPage() {
  const jobs = useJobs()
  const store = useJobsStore()
  const [filter, setFilter] = useState<Filter>('all')

  const active = jobs.filter(isActive)
  const finished = jobs.filter((j) => !isActive(j))
  const visible = filter === 'active' ? active : filter === 'finished' ? finished : jobs
  useDocumentTitle(active.length ? `(${active.length}) Render jobs` : 'Render jobs')

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: jobs.length },
    { id: 'active', label: 'Active', count: active.length },
    { id: 'finished', label: 'Finished', count: finished.length },
  ]

  return (
    <div className="mx-auto max-w-4xl">
      <section className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-6 sm:pt-12">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-walnut-600">Background work</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-4xl">Render jobs</h1>
          <p className="mt-2 text-sm text-muted">Live status of the renders you requested. Finished jobs stay here until you clear them.</p>
        </div>
        {finished.length > 0 && (
          <button type="button" onClick={store.clearFinished} className={buttonClass('outline')}>
            Clear finished
          </button>
        )}
      </section>

      {jobs.length === 0 ? (
        <EmptyState
          title="No jobs yet"
          body="Open a product and press “Request render”. Its progress will show up here."
          action={
            <Link to="/" className={buttonClass('dark')}>
              Browse the catalog
            </Link>
          }
        />
      ) : (
        <>
          <div role="group" aria-label="Filter jobs" className="mb-4 inline-flex rounded-full border border-line bg-surface p-1">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${filter === f.id ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'}`}
              >
                {f.label} <span className="tabular-nums opacity-70">{f.count}</span>
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">Nothing here.</p>
          ) : (
            <ul className="flex flex-col gap-3" aria-label="Jobs">
              {visible.map((job) => (
                <JobRow key={job.id} job={job} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
