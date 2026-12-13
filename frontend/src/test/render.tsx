import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { AppProviders } from '@/app/AppProviders'
import { makeQueryClient } from '@/app/queryClient'
import { pageRoutes } from '@/app/routes'
import { createJobsStore } from '@/features/jobs'

/** No live sync in component tests: they drive the store and the API mocks directly. */
const noSync = { maxStreams: 0, pollGapMs: 60_000 }

export function renderApp(path: string, store = createJobsStore(localStorage)) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <AppProviders jobsStore={store} jobSync={noSync}>
            <Outlet />
          </AppProviders>
        ),
        children: pageRoutes,
      },
    ],
    { initialEntries: [path] },
  )
  const utils = render(
    <QueryClientProvider client={makeQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...utils, router, store }
}
