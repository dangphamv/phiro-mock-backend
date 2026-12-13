import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { buttonClass } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { useAssetsQuery } from '../model/useAssetsQuery'
import { useCatalogParams } from '../model/useCatalogParams'
import { CatalogToolbar } from './CatalogToolbar'
import { ProductCardSkeleton } from './ProductCard'
import { VirtualGrid } from './VirtualGrid'

const numberFormat = new Intl.NumberFormat('en-US')
const plural = (n: number, word: string) => `${numberFormat.format(n)} ${word}${n === 1 ? '' : 's'}`

export function CatalogPage() {
  const { filters, input, setInput, isTyping, setStatus, reset } = useCatalogParams()
  useDocumentTitle(filters.q ? `“${filters.q}” in Catalog` : 'Catalog')

  const query = useAssetsQuery(filters)
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const total = query.data?.pages[0]?.total ?? 0

  const summary = query.isPending
    ? 'Loading…'
    : query.isPlaceholderData || isTyping
      ? 'Searching…'
      : plural(total, 'product')

  return (
    <div>
      <section className="flex flex-col gap-1 pt-6 pb-4 sm:pt-8 lg:flex-row lg:items-baseline lg:gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">The catalog</h1>
        <p className="text-sm text-muted">Open any piece to turn it 360° and request production renders.</p>
      </section>

      <CatalogToolbar input={input} onInput={setInput} status={filters.status} onStatus={setStatus} summary={summary} />

      {query.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6" aria-busy>
          {Array.from({ length: 12 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : query.isError && !items.length ? (
        <EmptyState
          title="We couldn’t load the catalog"
          body={query.error.message}
          action={
            <button type="button" onClick={() => query.refetch()} className={buttonClass('dark')}>
              Try again
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={filters.q ? `No products match “${filters.q}”` : 'No products match these filters'}
          body="Check the spelling or try a shorter name."
          action={
            <button type="button" onClick={reset} className={buttonClass('outline')}>
              Reset search
            </button>
          }
        />
      ) : (
        <div className={`transition-opacity ${query.isPlaceholderData ? 'opacity-50' : ''}`}>
          <VirtualGrid
            items={items}
            total={total}
            hasNextPage={query.hasNextPage}
            isFetchingNextPage={query.isFetchingNextPage}
            nextPageError={query.isFetchNextPageError}
            onLoadMore={query.fetchNextPage}
          />
          {!query.hasNextPage && (
            <p className="mt-10 text-center text-sm text-muted">You’ve reached the end · {plural(total, 'product')}</p>
          )}
        </div>
      )}
    </div>
  )
}
