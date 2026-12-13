import { Outlet, type RouteObject } from 'react-router'
import { CatalogPage } from '@/features/catalog'
import { AppLayout } from './AppLayout'
import { AppProviders } from './AppProviders'
import { NotFound, RouteError } from './RouteError'

const loadProductPage = () => import('@/features/product')
const loadJobsPage = () => import('@/features/jobs/ui/JobsPage')

/** Warms the lazy page chunks once the browser is idle, so the first click opens them instantly. */
export function preloadPages() {
  const run = () => void Promise.all([loadProductPage(), loadJobsPage()]).catch(() => {})
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 })
  else setTimeout(run, 2000)
}

/**
 * Pages under the shared layout. The catalog (landing page) ships in the main bundle;
 * the other pages are separate chunks loaded on first visit.
 */
export const pageRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      {
        // Pathless boundary inside the layout: a crashing page keeps the header and navigation.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <CatalogPage /> },
          {
            path: 'products/:id',
            lazy: async () => ({ Component: (await loadProductPage()).ProductPage }),
          },
          {
            path: 'jobs',
            lazy: async () => ({ Component: (await loadJobsPage()).JobsPage }),
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]

export const routes: RouteObject[] = [
  {
    element: (
      <AppProviders>
        <Outlet />
      </AppProviders>
    ),
    children: pageRoutes,
  },
]
