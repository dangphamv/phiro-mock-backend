import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { buttonClass } from '@/shared/ui/button'
import type { Asset } from '../types'
import { columnsFor, gapFor } from '../model/columns'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

const INFO_HEIGHT = 64

interface Props {
  items: Asset[]
  total: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  nextPageError: boolean
  onLoadMore: () => void
}

function useContainerWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(el.clientWidth || window.innerWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return width
}

export function VirtualGrid({ items, total, hasNextPage, isFetchingNextPage, nextPageError, onLoadMore }: Props) {
  const listRef = useRef<HTMLDivElement>(null)
  const width = useContainerWidth(listRef)
  const cols = columnsFor(width)
  const gap = gapFor(width)
  const cardWidth = Math.max(0, (width - gap * (cols - 1)) / cols)
  const rowHeight = cardWidth + INFO_HEIGHT + gap

  const dataRows = Math.ceil(items.length / cols)
  const rowCount = dataRows + (hasNextPage ? 1 : 0)

  const [scrollMargin, setScrollMargin] = useState(0)
  useLayoutEffect(() => {
    setScrollMargin(listRef.current?.offsetTop ?? 0)
  }, [width])

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => rowHeight || 300,
    overscan: 3,
    scrollMargin,
  })

  useEffect(() => {
    virtualizer.measure()
  }, [rowHeight, virtualizer])

  const virtualRows = virtualizer.getVirtualItems()
  const lastIndex = virtualRows.at(-1)?.index ?? -1

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !nextPageError && lastIndex >= dataRows - 2) onLoadMore()
  }, [lastIndex, dataRows, hasNextPage, isFetchingNextPage, nextPageError, onLoadMore])

  return (
    <div ref={listRef} role="list" aria-label="Products" style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
      {virtualRows.map((row) => {
        const isLoaderRow = row.index >= dataRows
        const rowItems = isLoaderRow ? [] : items.slice(row.index * cols, row.index * cols + cols)
        return (
          <div
            key={row.key}
            className="absolute inset-x-0 top-0 grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap,
              height: rowHeight - gap,
              transform: `translateY(${row.start - scrollMargin}px)`,
            }}
          >
            {isLoaderRow ? (
              nextPageError ? (
                <div className="col-span-full flex items-center justify-center gap-3 text-sm text-muted">
                  Couldn’t load more products.
                  <button type="button" onClick={onLoadMore} className={buttonClass('outline', 'sm')}>
                    Retry
                  </button>
                </div>
              ) : (
                Array.from({ length: cols }, (_, i) => <ProductCardSkeleton key={i} />)
              )
            ) : (
              rowItems.map((asset, i) => (
                <div role="listitem" key={asset.id} aria-posinset={row.index * cols + i + 1} aria-setsize={total}>
                  <ProductCard asset={asset} priority={row.index < 2} />
                </div>
              ))
            )}
          </div>
        )
      })}
    </div>
  )
}
