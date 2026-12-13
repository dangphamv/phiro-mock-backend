import { fetchAssets, type Asset } from '@/features/catalog'
import { apiUrl, request } from '@/shared/api/http'
import type { ProductFrames } from './types'

export const productKeys = {
  frames: (id: string) => ['products', id, 'frames'] as const,
}

export async function fetchFrames(productId: string, signal?: AbortSignal): Promise<ProductFrames> {
  const data = await request<ProductFrames>(`/api/products/${encodeURIComponent(productId)}/frames`, { signal })
  return { ...data, frames: data.frames.map((f) => ({ ...f, url: apiUrl(f.url) })) }
}

export const isAssetId = (id: string) => /^ast_\d{5}$/.test(id)

/**
 * The API has no "get asset by id" endpoint. Asset names end with the asset number
 * (`ast_00042` → "… 0042"), so a name search on that number finds it in one small request.
 */
export async function findAssetById(id: string, signal?: AbortSignal): Promise<Asset | null> {
  const number = id.replace(/^ast_0?/, '')
  const page = await fetchAssets({ q: number, limit: 200 }, signal)
  return page.items.find((a) => a.id === id) ?? null
}
