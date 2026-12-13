import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/http'

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        // 4xx (bad cursor, not found) won't fix itself; 429 is already retried by the HTTP client.
        retry: (count, err) => !(isApiError(err) && err.status < 500) && count < 2,
      },
    },
  })
}
