import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { isApiError } from '@/shared/api/http'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { buttonClass } from '@/shared/ui/button'
import { StatusPill } from '@/features/catalog'
import { useAsset } from '../model/useAsset'
import { useProductFrames } from '../model/useProductFrames'
import { Viewer360 } from '../viewer/Viewer360'
import { RequestRenderPanel } from './RequestRenderPanel'

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function ProductPage() {
  const { id = '' } = useParams()
  const frames = useProductFrames(id)
  const asset = useAsset(id)
  const name = asset.data?.name ?? id
  /** Lookup still running: wait, so a job is never saved under the bare id while the real name is coming. */
  const nameLoading = asset.isPending && asset.fetchStatus === 'fetching'
  useDocumentTitle(asset.data?.name ?? 'Product')

  if (isApiError(frames.error, 404)) return <ProductNotFound id={id} />

  return (
    <div className="pt-4 sm:pt-6">
      <BackToCatalog />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] lg:gap-10">
        {/* On desktop the viewer and its controls fit in one screen. */}
        <div className="mx-auto w-full lg:sticky lg:top-24 lg:max-w-[calc(100dvh-13.5rem)] lg:self-start">
          {frames.data ? (
            <Viewer360 key={id} frames={frames.data.frames} name={name} />
          ) : frames.isError ? (
            <div className="flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line text-sm text-muted">
              Couldn’t load the 360° view.
              <button type="button" onClick={() => frames.refetch()} className={buttonClass('outline', 'sm')}>
                Retry
              </button>
            </div>
          ) : (
            // Same footprint as the viewer (stage + 36px controls row), so nothing below it jumps.
            <div className="flex flex-col gap-3" aria-label="Loading 360° view">
              <div className="skeleton aspect-square rounded-2xl" />
              <div className="h-9" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <header>
            <p className="font-mono text-xs text-muted">{id}</p>
            {nameLoading ? (
              <div className="skeleton mt-2 h-9 w-3/4 rounded" aria-label="Loading product" />
            ) : (
              <h1 className="mt-1 font-display text-3xl font-medium tracking-tight sm:text-4xl">{name}</h1>
            )}
            {nameLoading && <FactsSkeleton />}
            {asset.data && (
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <Fact label="Project">{asset.data.project}</Fact>
                <Fact label="Status">
                  <StatusPill status={asset.data.status} />
                </Fact>
                <Fact label="Added">{dateFormat.format(new Date(asset.data.created_at))}</Fact>
                <Fact label="360° views">{frames.data ? `${frames.data.frames.length} angles` : '—'}</Fact>
              </dl>
            )}
          </header>
          <RequestRenderPanel productId={id} productName={nameLoading ? undefined : name} />
        </div>
      </div>
    </div>
  )
}

function FactsSkeleton() {
  return (
    <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5 py-0.5">
          <div className="skeleton h-3.5 w-16 rounded" />
          <div className="skeleton h-4 w-24 rounded" />
        </div>
      ))}
    </div>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

/** Goes back when we came from a catalog card, so its search, filter and scroll position are restored. */
function BackToCatalog() {
  const location = useLocation()
  const navigate = useNavigate()
  const fromCatalog = !!(location.state as { asset?: unknown } | null)?.asset && location.key !== 'default'
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
      <Link
        to="/"
        onClick={(e) => {
          if (!fromCatalog) return
          e.preventDefault()
          navigate(-1)
        }}
        className="hover:text-ink"
      >
        ← Catalog
      </Link>
    </nav>
  )
}

function ProductNotFound({ id }: { id: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <h1 className="font-display text-3xl">Product not found</h1>
      <p className="text-muted">
        There is no product with the id <span className="font-mono">{id}</span>.
      </p>
      <Link to="/" className={buttonClass('dark', 'md', 'mt-2')}>
        Back to catalog
      </Link>
    </div>
  )
}
