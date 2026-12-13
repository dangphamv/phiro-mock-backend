import { useQuery } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/http'
import { fetchFrames, productKeys } from '../api'

export function useProductFrames(id: string) {
  return useQuery({
    queryKey: productKeys.frames(id),
    queryFn: ({ signal }) => fetchFrames(id, signal),
    staleTime: Infinity,
    retry: (count, err) => !isApiError(err, 404) && count < 2,
  })
}
