import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { isActive, useJobs } from '@/features/jobs'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-ink text-canvas' : 'text-muted hover:bg-sand hover:text-ink'
  }`

export function AppLayout() {
  const activeJobs = useJobs().filter(isActive).length

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tracking-tight text-walnut">Phiro</span>
            <span className="hidden text-xs uppercase tracking-[0.2em] text-muted sm:inline">Furniture</span>
          </NavLink>
          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Catalog
            </NavLink>
            <NavLink to="/jobs" className={navClass}>
              Jobs
              {activeJobs > 0 && (
                <span
                  className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-walnut px-1.5 text-[11px] leading-5 text-canvas"
                  aria-label={`${activeJobs} active`}
                >
                  {activeJobs}
                </span>
              )}
            </NavLink>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-16 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      {/* Every full page load has key "default"; key those by URL so one page's scroll never leaks into another. */}
      <ScrollRestoration getKey={(loc) => (loc.key === 'default' ? loc.pathname + loc.search : loc.key)} />
    </div>
  )
}
