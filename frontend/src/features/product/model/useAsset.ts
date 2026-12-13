import { useQuery, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import { assetKeys, type Asset, type AssetPage } from '@/features/catalog'
import { findAssetById, isAssetId } from '../api'

function fromCatalogCache(queryClient: QueryClient, id: string): Asset | undefined {
  for (const [, data] of queryClient.getQueriesData<InfiniteData<AssetPage>>({ queryKey: assetKeys.all })) {
    const hit = data?.pages?.flatMap((p) => p.items).find((a) => a.id === id)
    if (hit) return hit
  }
}

/** Asset details, from (in order) the card that linked here, the catalog cache, or a lookup request. */
export function useAsset(id: string) {
  const location = useLocation()
  const queryClient = useQueryClient()
  const fromState = (location.state as { asset?: Asset } | null)?.asset
  const initial = fromState?.id === id ? fromState : fromCatalogCache(queryClient, id)

  return useQuery({
    queryKey: assetKeys.detail(id),
    queryFn: ({ signal }) => findAssetById(id, signal),
    initialData: initial,
    staleTime: Infinity,
    enabled: isAssetId(id),
  })
}
