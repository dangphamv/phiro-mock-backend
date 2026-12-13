import type { Asset, AssetStatus } from '@/features/catalog'
import type { JobSnapshot } from '@/features/jobs'

const STATUSES: AssetStatus[] = ['draft', 'review', 'approved', 'archived']

export function makeAsset(n: number, name?: string): Asset {
  const num = String(n).padStart(4, '0')
  return {
    id: `ast_${String(n).padStart(5, '0')}`,
    name: name ?? `Stella poster ${num}`,
    project: 'Nordic Loft',
    status: STATUSES[n % 4],
    created_at: '2026-11-30T19:00:00Z',
    width: 500,
    height: 500,
    url: `/img/assets/ast_${String(n).padStart(5, '0')}.png`,
  }
}

export const makeAssets = (count: number, start = 0) =>
  Array.from({ length: count }, (_, i) => makeAsset(start + i))

export function makeJob(overrides: Partial<JobSnapshot> = {}): JobSnapshot {
  return {
    job_id: 'job_abc123',
    status: 'running',
    progress: 42,
    created_at: '2026-12-13T08:00:00Z',
    error: null,
    ...overrides,
  }
}

export const makeFrames = (productId: string) => ({
  product_id: productId,
  frames: Array.from({ length: 36 }, (_, i) => ({
    index: i,
    angle: i * 10,
    url: `/img/frames/${productId}/${i}.png`,
    width: 1920,
    height: 1920,
  })),
})
