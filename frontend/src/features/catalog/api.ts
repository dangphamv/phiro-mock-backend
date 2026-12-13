import { config } from '@/config'
import { apiUrl, request } from '@/shared/api/http'
import type { AssetFilters, AssetPage } from './types'

export const assetKeys = {
  all: ['assets'] as const,
  list: (filters: AssetFilters) => [...assetKeys.all, 'list', filters] as const,
  detail: (id: string) => [...assetKeys.all, 'detail', id] as const,
}

export interface FetchAssetsParams extends Partial<AssetFilters> {
  /** `next_cursor` from the previous page, sent back untouched. */
  cursor?: string | null
  limit?: number
}

export async function fetchAssets(
  { q, status, cursor, limit = config.catalog.pageSize }: FetchAssetsParams,
  signal?: AbortSignal,
): Promise<AssetPage> {
  const page = await request<AssetPage>('/api/assets', {
    query: { limit, q: q?.trim(), status, cursor },
    signal,
  })
  return { ...page, items: page.items.map((a) => ({ ...a, url: apiUrl(a.url) })) }
}
