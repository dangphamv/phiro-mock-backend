export const ASSET_STATUSES = ['draft', 'review', 'approved', 'archived'] as const
export type AssetStatus = (typeof ASSET_STATUSES)[number]

export const isAssetStatus = (value: unknown): value is AssetStatus =>
  ASSET_STATUSES.includes(value as AssetStatus)

export interface Asset {
  id: string
  name: string
  project: string
  status: AssetStatus
  created_at: string
  width: number
  height: number
  /** Ready to use in `<img src>` (resolved against the API origin). */
  url: string
}

export interface AssetPage {
  items: Asset[]
  next_cursor: string | null
  total: number
}

export interface AssetFilters {
  q: string
  status: AssetStatus | ''
}
