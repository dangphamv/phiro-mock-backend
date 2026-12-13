import { useEffect, useRef } from 'react'
import type { AssetStatus } from '../types'

const STATUS_FILTERS: { value: AssetStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'approved', label: 'Approved' },
  { value: 'review', label: 'In review' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

interface Props {
  input: string
  onInput: (value: string) => void
  status: AssetStatus | ''
  onStatus: (value: AssetStatus | '') => void
  summary: string
}

export function CatalogToolbar({ input, onInput, status, onStatus, summary }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  // "/" focuses the search box, like most catalogs.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName)) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="z-20 -mx-4 mb-5 border-b border-line/60 bg-canvas/90 px-4 py-3 backdrop-blur-md sm:sticky sm:top-16 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative flex-1 lg:max-w-md">
          <label htmlFor="catalog-search" className="sr-only">
            Search products by name
          </label>
          <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted">
            <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.6-1.9L18 18" />
          </svg>
          <input
            id="catalog-search"
            ref={inputRef}
            type="search"
            value={input}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Search by name…"
            onChange={(e) => onInput(e.target.value)}
            className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-12 text-sm shadow-sm outline-none transition placeholder:text-muted/80 focus:border-walnut focus:ring-2 focus:ring-walnut/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {input ? (
            <button
              type="button"
              onClick={() => {
                onInput('')
                inputRef.current?.focus()
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs text-muted hover:bg-sand hover:text-ink"
              aria-label="Clear search"
            >
              Clear
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-muted sm:block">
              /
            </kbd>
          )}
        </form>

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => onStatus(f.value)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                status === f.value ? 'border-ink bg-ink text-canvas' : 'border-line bg-surface text-muted hover:border-ink/40 hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <p className="text-sm text-muted lg:ml-auto" aria-live="polite">
          {summary}
        </p>
      </div>
    </div>
  )
}
