import { describe, expect, it } from 'vitest'
import { loadOrder, nearestLoaded } from './frames'

describe('loadOrder', () => {
  it('loads the four sides first, then 30° steps, and covers every frame once', () => {
    const order = loadOrder(36)
    expect(order.slice(0, 4)).toEqual([0, 9, 18, 27])
    expect(order.slice(4, 12)).toEqual([3, 6, 12, 15, 21, 24, 30, 33])
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 36 }, (_, i) => i))
  })
})

describe('nearestLoaded', () => {
  const loaded = Array.from({ length: 36 }, (_, i) => i % 9 === 0)
  it('returns the target when loaded', () => expect(nearestLoaded(9, loaded)).toBe(9))
  it('finds the closest loaded frame', () => expect(nearestLoaded(11, loaded)).toBe(9))
  it('wraps around the circle', () => expect(nearestLoaded(34, loaded)).toBe(0))
  it('returns -1 when nothing is loaded', () => expect(nearestLoaded(3, Array(36).fill(false))).toBe(-1))
})
