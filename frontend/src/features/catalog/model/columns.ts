/** Column count for a grid width. Keeps ≥10 whole cards in view on common desktop screens. */
export function columnsFor(width: number): number {
  if (width < 520) return 2
  if (width < 800) return 3
  if (width < 1000) return 4
  if (width < 1200) return 5
  if (width < 1500) return 6
  return 7
}

export const gapFor = (width: number) => (width < 640 ? 12 : 20)
