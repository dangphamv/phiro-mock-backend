import { useEffect, useState } from 'react'
import { config } from '@/config'
import type { Frame } from '../types'
import { loadOrder } from './frames'

/**
 * Preloads + decodes frames in coarse-to-fine order. Returns which frames are ready to show.
 * Mount it once per product (the viewer is keyed by product id).
 */
export function useFramePreloader(frames: Frame[]) {
  const [loaded, setLoaded] = useState<boolean[]>(() => Array(frames.length).fill(false))
  const [failed, setFailed] = useState(0)

  useEffect(() => {
    let cancelled = false
    const images: HTMLImageElement[] = []
    const queue = loadOrder(frames.length)

    const load = async (index: number) => {
      const img = new Image()
      img.decoding = 'async'
      img.src = frames[index].url
      images.push(img)
      try {
        await img.decode()
        if (cancelled) return
        setLoaded((prev) => {
          const copy = prev.slice()
          copy[index] = true
          return copy
        })
      } catch {
        if (!cancelled) setFailed((f) => f + 1)
      }
    }
    const worker = async (): Promise<void> => {
      const index = queue.shift()
      if (index === undefined || cancelled) return
      await load(index)
      return worker()
    }
    // The first frame alone: parallel downloads would split the bandwidth and show it ~3× later on slow networks.
    const first = queue.shift()
    void (first === undefined ? Promise.resolve() : load(first)).then(() => {
      for (let i = 0; i < config.viewer.preloadConcurrency && !cancelled; i++) void worker()
    })

    return () => {
      cancelled = true
      for (const img of images) img.src = '' // abort in-flight downloads
    }
  }, [frames])

  const count = loaded.filter(Boolean).length
  return { loaded, count, failed, total: frames.length }
}
