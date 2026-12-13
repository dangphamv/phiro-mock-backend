import { memo, useState } from 'react'
import { Link } from 'react-router'
import type { Asset } from '../types'
import { StatusPill } from './StatusPill'

/** `priority`: above the fold, so it is fetched first and never lazily (it is the page's LCP candidate). */
export const ProductCard = memo(function ProductCard({ asset, priority }: { asset: Asset; priority?: boolean }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <Link
      to={`/products/${asset.id}`}
      state={{ asset }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-line/70 bg-surface transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(60,40,20,0.35)] focus-visible:shadow-lg"
    >
      <div className={`relative aspect-square overflow-hidden ${loaded ? 'bg-sand' : 'skeleton'}`}>
        <img
          src={asset.url}
          alt={asset.name}
          width={asset.width}
          height={asset.height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
        <span className="absolute right-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-walnut opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          360° view
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 py-2.5">
        <h2 className="truncate text-sm font-medium" title={asset.name}>
          {asset.name}
        </h2>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-muted">{asset.project}</span>
          <StatusPill status={asset.status} />
        </div>
      </div>
    </Link>
  )
})

export function ProductCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-line/70 bg-surface" aria-hidden>
      <div className="skeleton aspect-square" />
      <div className="flex flex-col gap-2 px-3 py-3">
        <div className="skeleton h-3.5 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
      </div>
    </div>
  )
}
