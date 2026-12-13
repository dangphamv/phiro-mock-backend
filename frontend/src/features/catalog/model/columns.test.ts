import { describe, expect, it } from 'vitest'
import { columnsFor, gapFor } from './columns'

const GRID_TOP = 230 // header + title + sticky toolbar
const INFO = 64

function wholeCardsInView(viewportW: number, viewportH: number) {
  const width = Math.min(viewportW, 1600) - 64
  const cols = columnsFor(width)
  const gap = gapFor(width)
  const row = (width - (cols - 1) * gap) / cols + INFO + gap
  return cols * Math.floor((viewportH - GRID_TOP + gap) / row)
}

describe('columnsFor', () => {
  it.each([
    [375, 2],
    [768, 3],
    [960, 4],
    [1100, 5],
    [1376, 6],
    [1536, 7],
  ])('%ipx → %i columns', (width, cols) => expect(columnsFor(width)).toBe(cols))

  it.each([
    [1440, 900],
    [1536, 864],
    [1920, 1080],
  ])('shows at least 10 whole products on a %i×%i desktop', (w, h) => {
    expect(wholeCardsInView(w, h)).toBeGreaterThanOrEqual(10)
  })
})
