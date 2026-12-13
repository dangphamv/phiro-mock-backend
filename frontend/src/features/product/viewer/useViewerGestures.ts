import { useEffect, useRef, useState, type Dispatch, type PointerEvent, type RefObject, type MouseEvent } from 'react'
import { config } from '@/config'
import type { Point, Size, ViewAction, ViewState, ZoomPan } from './viewState'

/** A drag across the full stage width turns the product once. */
const TURNS_PER_WIDTH = 1
const DOUBLE_TAP_MS = 300
const TAP_SLOP_PX = 10

type Gesture =
  | { kind: 'rotate'; startX: number; startIndex: number }
  | { kind: 'pan'; start: Point; startPan: Point }
  | { kind: 'pinch'; startDist: number; start: ZoomPan; startCenter: Point }

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

const sizeOf = (el: HTMLElement | null): Size => ({ width: el?.clientWidth ?? 0, height: el?.clientHeight ?? 0 })

/** Client coordinates → coordinates relative to the element's centre. */
function toCentred(el: HTMLElement, clientX: number, clientY: number): Point {
  const r = el.getBoundingClientRect()
  return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 }
}

/**
 * Turns pointer input on the stage into view actions:
 * 1 finger/mouse drag rotates (or pans when zoomed), 2 fingers pinch-zoom, double tap/click toggles zoom,
 * Ctrl/⌘ + wheel (and trackpad pinch) zooms at the cursor. Plain wheel keeps scrolling the page.
 */
export function useViewerGestures(
  stageRef: RefObject<HTMLElement | null>,
  view: ViewState,
  dispatch: Dispatch<ViewAction>,
  onInteract: () => void,
) {
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const lastTap = useRef(0)
  const lastPointerType = useRef('mouse')
  const downAt = useRef<Point | null>(null)

  // Handlers read the latest view and callback without re-binding listeners.
  const viewRef = useRef(view)
  const onInteractRef = useRef(onInteract)
  useEffect(() => {
    viewRef.current = view
    onInteractRef.current = onInteract
  })

  const stageSize = () => sizeOf(stageRef.current)
  const toStage = (clientX: number, clientY: number) => toCentred(stageRef.current!, clientX, clientY)

  const toggleZoomAt = (point: Point) =>
    dispatch(
      viewRef.current.zoom > 1
        ? { type: 'resetZoom' }
        : { type: 'zoom', zoom: config.viewer.doubleTapZoom, anchor: point, size: stageSize() },
    )

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      onInteractRef.current()
      dispatch({
        type: 'zoom',
        zoom: viewRef.current.zoom * Math.exp(-e.deltaY * 0.01),
        anchor: toCentred(el, e.clientX, e.clientY),
        size: sizeOf(el),
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [stageRef, dispatch])

  /** (Re)starts the gesture that matches the pointers now down. */
  const beginGesture = () => {
    const pts = [...pointers.current.values()]
    const { zoom, pan, index } = viewRef.current
    if (pts.length >= 2) {
      gesture.current = { kind: 'pinch', startDist: distance(pts[0], pts[1]), start: { zoom, pan }, startCenter: midpoint(pts[0], pts[1]) }
    } else if (pts.length === 1) {
      gesture.current = zoom > 1 ? { kind: 'pan', start: pts[0], startPan: pan } : { kind: 'rotate', startX: pts[0].x, startIndex: index }
    } else {
      gesture.current = null
    }
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    lastPointerType.current = e.pointerType
    const point = toStage(e.clientX, e.clientY)
    downAt.current = pointers.current.size === 0 ? point : null
    pointers.current.set(e.pointerId, point)
    onInteract()
    setDragging(true)
    beginGesture()
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, toStage(e.clientX, e.clientY))
    const g = gesture.current
    const pts = [...pointers.current.values()]
    if (!g) return

    if (g.kind === 'rotate') {
      const width = stageRef.current?.clientWidth || 1
      const turned = ((pts[0].x - g.startX) / width) * viewRef.current.frameCount * TURNS_PER_WIDTH
      dispatch({ type: 'rotateTo', index: g.startIndex - turned })
    } else if (g.kind === 'pan') {
      dispatch({ type: 'pan', pan: { x: g.startPan.x + pts[0].x - g.start.x, y: g.startPan.y + pts[0].y - g.start.y }, size: stageSize() })
    } else if (pts.length >= 2) {
      dispatch({
        type: 'zoom',
        zoom: (g.start.zoom * distance(pts[0], pts[1])) / g.startDist,
        from: g.start,
        anchor: g.startCenter,
        target: midpoint(pts[0], pts[1]),
        size: stageSize(),
      })
    }
  }

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    if (pointers.current.size === 0) {
      setDragging(false)
      // Double tap on touch toggles zoom (mouse uses dblclick). A drag is not a tap.
      const up = toStage(e.clientX, e.clientY)
      if (e.pointerType === 'touch' && downAt.current && distance(downAt.current, up) < TAP_SLOP_PX) {
        const now = Date.now()
        if (now - lastTap.current < DOUBLE_TAP_MS) {
          toggleZoomAt(up)
          lastTap.current = 0
        } else {
          lastTap.current = now
        }
      }
    }
    beginGesture() // pinch → pan/rotate with the remaining finger
  }

  const onDoubleClick = (e: MouseEvent<HTMLElement>) => {
    // Mobile browsers also fire dblclick after a double tap, which onPointerUp already handled.
    if (lastPointerType.current === 'touch') return
    onInteract()
    toggleZoomAt(toStage(e.clientX, e.clientY))
  }

  return {
    dragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onDoubleClick },
    stageSize,
  }
}
