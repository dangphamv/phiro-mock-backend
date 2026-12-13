import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { assetKeys, fetchAssets } from '../api'
import type { AssetFilters } from '../types'

/** Cursor-paginated catalog. A new search or filter is a new key, so it always restarts without a cursor. */
export function useAssetsQuery(filters: AssetFilters) {
  return useInfiniteQuery({
    queryKey: assetKeys.list(filters),
    queryFn: ({ pageParam, signal }) => fetchAssets({ ...filters, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  })
}
