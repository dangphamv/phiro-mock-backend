/**
 * Coarse-to-fine load order: 4 sides first (every 90°), then every 30°, then the rest.
 * The viewer can spin roughly after a few frames instead of waiting for all 36 (~33 MB).
 */
export function loadOrder(count: number, steps = [9, 3, 1]): number[] {
  const order: number[] = []
  const seen = new Set<number>()
  for (const step of steps) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i)
        order.push(i)
      }
    }
  }
  return order
}

/** Closest loaded frame to `target`, walking both ways around the circle. -1 if none. */
export function nearestLoaded(target: number, loaded: readonly boolean[]): number {
  const n = loaded.length
  if (!n) return -1
  const t = ((target % n) + n) % n
  for (let d = 0; d <= n / 2; d++) {
    if (loaded[(t + d) % n]) return (t + d) % n
    if (loaded[(t - d + n) % n]) return (t - d + n) % n
  }
  return -1
}
