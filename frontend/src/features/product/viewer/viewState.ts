import { config } from '@/config'

/**
 * State of the 360° viewer as a pure reducer: which frame, how far zoomed, where panned.
 * All geometry lives here so it can be unit tested without a DOM.
 */
export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export interface ZoomPan {
  zoom: number
  pan: Point
}

export interface ViewState extends ZoomPan {
  frameCount: number
  index: number
}

export type ViewAction =
  | { type: 'rotateTo'; index: number }
  | { type: 'rotateBy'; delta: number }
  /**
   * Zoom to `zoom`, keeping the stage point `anchor` (of `from`, default: current view) under `target`
   * (default: `anchor`). Pinch passes its start view and moving centre; wheel/double-click pass one point.
   */
  | { type: 'zoom'; zoom: number; size: Size; anchor?: Point; target?: Point; from?: ZoomPan }
  | { type: 'pan'; pan: Point; size: Size }
  | { type: 'resetZoom' }

const ORIGIN: Point = { x: 0, y: 0 }
const { minZoom, maxZoom } = config.viewer

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Wraps any (also fractional or negative) frame position onto 0…count-1. */
export const wrap = (i: number, count: number) => ((Math.round(i) % count) + count) % count

/** Keeps a zoomed image covering the stage: no empty edge can be dragged into view. Points are relative to the centre. */
export function clampPan(pan: Point, zoom: number, size: Size): Point {
  const maxX = ((zoom - 1) * size.width) / 2
  const maxY = ((zoom - 1) * size.height) / 2
  return { x: clamp(pan.x, -maxX, maxX), y: clamp(pan.y, -maxY, maxY) }
}

export function zoomAround(from: ZoomPan, nextZoom: number, size: Size, anchor = ORIGIN, target = anchor): ZoomPan {
  const zoom = clamp(nextZoom, minZoom, maxZoom)
  if (zoom === 1) return { zoom, pan: ORIGIN }
  const ratio = zoom / from.zoom
  const pan = { x: target.x - (anchor.x - from.pan.x) * ratio, y: target.y - (anchor.y - from.pan.y) * ratio }
  return { zoom, pan: clampPan(pan, zoom, size) }
}

export const initialView = (frameCount: number): ViewState => ({ frameCount, index: 0, zoom: 1, pan: ORIGIN })

export function viewReducer(state: ViewState, action: ViewAction): ViewState {
  switch (action.type) {
    case 'rotateTo':
      return { ...state, index: wrap(action.index, state.frameCount) }
    case 'rotateBy':
      return { ...state, index: wrap(state.index + action.delta, state.frameCount) }
    case 'zoom':
      return { ...state, ...zoomAround(action.from ?? state, action.zoom, action.size, action.anchor, action.target) }
    case 'pan':
      return { ...state, pan: clampPan(action.pan, state.zoom, action.size) }
    case 'resetZoom':
      return { ...state, zoom: 1, pan: ORIGIN }
  }
}
