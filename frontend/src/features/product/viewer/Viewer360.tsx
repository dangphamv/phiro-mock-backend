import { useEffect, useId, useReducer, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent } from 'react'
import { config } from '@/config'
import type { Frame } from '../types'
import { nearestLoaded } from './frames'
import { useFramePreloader } from './useFramePreloader'
import { useViewerGestures } from './useViewerGestures'
import { initialView, viewReducer, wrap } from './viewState'

const { minZoom, maxZoom, autoplayFrameMs } = config.viewer
const media = (query: string) => window.matchMedia(query).matches

/** 360° product viewer. Mount one per product (key it by product id). */
export function Viewer360({ frames, name }: { frames: Frame[]; name: string }) {
  const n = frames.length
  const { loaded, count, failed } = useFramePreloader(frames)
  const [view, dispatch] = useReducer(viewReducer, n, initialView)
  /** null until the user decides; then we spin once every frame is in. */
  const [userPlaying, setPlaying] = useState<boolean | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const hintId = useId()
  const stop = () => setPlaying(false)
  const { dragging, handlers, stageSize } = useViewerGestures(stageRef, view, dispatch, stop)

  const allLoaded = count === n
  const settled = count + failed === n
  const playing = userPlaying ?? (allLoaded && !media('(prefers-reduced-motion: reduce)'))
  const shown = nearestLoaded(view.index, loaded)
  const angle = frames[wrap(view.index, n)]?.angle ?? 0
  const zoomed = view.zoom > 1

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => dispatch({ type: 'rotateBy', delta: 1 }), autoplayFrameMs)
    return () => clearInterval(t)
  }, [playing])

  const zoomBy = (factor: number) => {
    stop()
    dispatch({ type: 'zoom', zoom: view.zoom * factor, size: stageSize() })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => dispatch({ type: 'rotateBy', delta: -1 }),
      ArrowRight: () => dispatch({ type: 'rotateBy', delta: 1 }),
      '+': () => zoomBy(1.25),
      '=': () => zoomBy(1.25),
      '-': () => zoomBy(1 / 1.25),
      '0': () => dispatch({ type: 'resetZoom' }),
    }
    const action = actions[e.key]
    if (!action) return
    e.preventDefault()
    stop()
    action()
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Stage (gestures + keyboard) and its overlay controls are siblings: no interactive element inside another. */}
      <div className="relative">
        <div
          ref={stageRef}
          role="application"
          aria-roledescription="360° viewer"
          aria-label={`${name}, rotated ${angle}°`}
          aria-describedby={hintId}
          tabIndex={0}
          onKeyDown={onKeyDown}
          {...handlers}
          className={`relative aspect-square w-full select-none overflow-hidden rounded-2xl border border-line/70 bg-[radial-gradient(ellipse_at_50%_60%,#ffffff_0%,#f1ece4_75%)] ${
            dragging ? 'cursor-grabbing' : zoomed ? 'cursor-grab' : 'cursor-ew-resize'
          }`}
          // pan-y keeps vertical page scrolling on phones; once zoomed, every touch belongs to the viewer.
          style={{ touchAction: zoomed ? 'none' : 'pan-y' }}
        >
          {shown >= 0 ? (
            <img
              src={frames[shown].url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain will-change-transform"
              style={{
                transform: `translate3d(${view.pan.x}px, ${view.pan.y}px, 0) scale(${view.zoom})`,
                transition: dragging ? 'none' : 'transform 160ms ease-out',
              }}
            />
          ) : (
            <div className="skeleton absolute inset-0" />
          )}
          <StageOverlay loaded={count} failed={failed} total={n} settled={settled} hint={allLoaded && userPlaying === null} />
        </div>
        <p id={hintId} className="sr-only">
          Use the left and right arrow keys to turn, plus and minus to zoom, 0 to reset the zoom.
        </p>

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <IconButton label="Zoom in" onClick={() => zoomBy(1.5)} disabled={view.zoom >= maxZoom}>
            +
          </IconButton>
          <IconButton label="Zoom out" onClick={() => zoomBy(1 / 1.5)} disabled={view.zoom <= minZoom}>
            −
          </IconButton>
          {zoomed && (
            <IconButton label="Reset zoom" onClick={() => dispatch({ type: 'resetZoom' })}>
              ⤢
            </IconButton>
          )}
        </div>
        <span
          aria-hidden
          data-testid="viewer-readout"
          className="pointer-events-none absolute left-3 top-3 rounded-full bg-surface px-2.5 py-1 font-mono text-xs tabular-nums text-muted"
        >
          {angle}°{zoomed && ` · ${view.zoom.toFixed(1)}×`}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sand"
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Spin'}
        </button>
        <label className="flex flex-1 items-center gap-3">
          <span className="sr-only">Rotation angle</span>
          <input
            type="range"
            min={0}
            max={n - 1}
            step={1}
            value={view.index}
            onChange={(e) => {
              stop()
              dispatch({ type: 'rotateTo', index: Number(e.target.value) })
            }}
            aria-valuetext={`${angle} degrees`}
            className="h-1.5 w-full cursor-pointer accent-walnut"
          />
        </label>
      </div>
    </div>
  )
}

/** Loading progress, load failures, or the first-use hint, at the bottom of the stage. */
function StageOverlay({ loaded, failed, total, settled, hint }: { loaded: number; failed: number; total: number; settled: boolean; hint: boolean }) {
  if (!settled) {
    return (
      <div className="absolute inset-x-6 bottom-5 flex flex-col items-center gap-2" aria-live="polite">
        <div
          role="progressbar"
          aria-label="Loading 360° frames"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={loaded}
          className="h-1 w-40 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full bg-walnut transition-[width]" style={{ width: `${(loaded / total) * 100}%` }} />
        </div>
        <span className="text-xs text-muted">
          Loading angles {loaded}/{total}
        </span>
      </div>
    )
  }
  if (failed > 0) {
    return (
      <div role="status" className="absolute inset-x-0 bottom-5 flex justify-center">
        <span className="rounded-full bg-clay-50 px-3 py-1.5 text-xs text-clay">
          {failed} of {total} angles couldn’t load · rotation skips them
        </span>
      </div>
    )
  }
  if (!hint) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
      <span className="rounded-full bg-ink/75 px-3 py-1.5 text-xs text-canvas backdrop-blur">
        ⟷ Drag to rotate · {media('(pointer: coarse)') ? 'pinch or double-tap' : 'double-click or Ctrl + scroll'} to zoom
      </span>
    </div>
  )
}

function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-full border border-line bg-surface/90 text-lg leading-none shadow-sm backdrop-blur hover:bg-surface disabled:opacity-40"
      {...props}
    >
      {children}
    </button>
  )
}
