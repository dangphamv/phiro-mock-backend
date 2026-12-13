import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { config } from '@/config'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { isAssetStatus, type AssetFilters, type AssetStatus } from '../types'

const withParam = (key: string, value: string) => (prev: URLSearchParams) => {
  const next = new URLSearchParams(prev)
  if (value) next.set(key, value)
  else next.delete(key)
  return next
}

/**
 * Catalog filters, with the URL (`?q=&status=`) as the source of truth: results are shareable
 * and survive Back. The search box is local state, debounced into the URL.
 */
export function useCatalogParams() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const rawStatus = params.get('status')
  const status: AssetStatus | '' = isAssetStatus(rawStatus) ? rawStatus : ''

  const [input, setInput] = useState(q)
  const debounced = useDebouncedValue(input.trim(), config.catalog.searchDebounceMs)

  // URL changed from outside (Back, nav link): show it in the box.
  const [prevQ, setPrevQ] = useState(q)
  if (q !== prevQ) {
    setPrevQ(q)
    if (q !== input.trim()) setInput(q)
  }

  // Push only fresh debounced input to the URL, so an outside change is never overwritten by stale input.
  const lastDebounced = useRef(debounced)
  useEffect(() => {
    if (debounced === lastDebounced.current) return
    lastDebounced.current = debounced
    if (debounced !== q) setParams(withParam('q', debounced), { replace: true })
  }, [debounced, q, setParams])

  const filters: AssetFilters = { q, status }

  return {
    filters,
    input,
    setInput,
    /** The box differs from the applied search: results are about to change. */
    isTyping: input.trim() !== q,
    setStatus: (value: AssetStatus | '') => setParams(withParam('status', value), { replace: true }),
    reset: () => {
      setInput('')
      setParams({}, { replace: true })
    },
  }
}
