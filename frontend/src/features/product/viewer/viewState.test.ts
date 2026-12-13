import { describe, expect, it } from 'vitest'
import { clampPan, initialView, viewReducer, wrap, zoomAround } from './viewState'

const size = { width: 400, height: 400 }

describe('viewReducer', () => {
  it('rotates around the circle in both directions', () => {
    let s = initialView(36)
    s = viewReducer(s, { type: 'rotateBy', delta: -1 })
    expect(s.index).toBe(35)
    s = viewReducer(s, { type: 'rotateBy', delta: 2 })
    expect(s.index).toBe(1)
    expect(viewReducer(s, { type: 'rotateTo', index: 73 }).index).toBe(1)
  })

  it('clamps zoom to the allowed range and resets pan at 1×', () => {
    let s = viewReducer(initialView(36), { type: 'zoom', zoom: 10, size })
    expect(s.zoom).toBe(4)
    s = viewReducer(s, { type: 'zoom', zoom: 0.2, size })
    expect(s).toMatchObject({ zoom: 1, pan: { x: 0, y: 0 } })
  })

  it('pans only within the zoomed image', () => {
    let s = viewReducer(initialView(36), { type: 'zoom', zoom: 2, size })
    s = viewReducer(s, { type: 'pan', pan: { x: 999, y: -999 }, size })
    expect(s.pan).toEqual({ x: 200, y: -200 })
  })
})

describe('zoomAround', () => {
  it('keeps the point under the cursor still', () => {
    const anchor = { x: 100, y: -50 }
    const z = zoomAround({ zoom: 1, pan: { x: 0, y: 0 } }, 2, size, anchor)
    // The image point that was at `anchor` (image coords = anchor at 1×) is still at `anchor`.
    expect(z.pan.x + anchor.x * z.zoom).toBeCloseTo(anchor.x)
    expect(z.pan.y + anchor.y * z.zoom).toBeCloseTo(anchor.y)
  })

  it('follows a moving pinch centre', () => {
    const z = zoomAround({ zoom: 1, pan: { x: 0, y: 0 } }, 2, size, { x: 0, y: 0 }, { x: 30, y: 0 })
    expect(z.pan).toEqual({ x: 30, y: 0 })
  })
})

describe('helpers', () => {
  it('wrap handles negatives and overflow', () => {
    expect(wrap(-1, 36)).toBe(35)
    expect(wrap(37, 36)).toBe(1)
  })
  it('clampPan allows no movement at 1×', () => {
    expect(clampPan({ x: 50, y: 50 }, 1, size)).toEqual({ x: 0, y: 0 })
  })
})
