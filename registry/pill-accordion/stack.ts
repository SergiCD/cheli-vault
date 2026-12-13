/** One pill of the stack, as its springs have it right now. */
export interface Pill {
  /** 0 closed, 1 open; springs past both ends. */
  open: number
  /** How squashed it is by its neighbours; negative is stretched. */
  squash: number
  /** Height of what it holds when open. */
  panel: number
}

export interface Placed {
  y: number
  width: number
  height: number
}

/* a pill at rest, and how much thinner it gets while another one is open */
export const PILL = 54
const SHY = 6
const GAP = 8
const WIDTH = 304

/**
 * Pile the pills on top of each other. Every one rests on the one above, so
 * they push instead of overlapping, and the ink is kept: squashed, a pill
 * spreads to the sides. `calm` is 1 while some pill is open and the rest
 * give it room.
 */
export function stack(pills: readonly Pill[], calm: number): { placed: Placed[]; height: number } {
  let y = 0
  const placed = pills.map(({ open, squash, panel }) => {
    const shy = calm * (1 - Math.min(1, Math.max(0, open)))
    const height = Math.max(PILL * 0.6, (PILL - SHY * shy + panel * Math.max(-0.12, open)) * (1 - squash))
    const width = WIDTH + 8 * open - 12 * shy + squash * 60
    const at = { y, width, height }
    // pressed together, the gap between them closes too
    y += height + GAP * (1 - Math.min(0.8, Math.max(-0.5, squash * 3)))
    return at
  })
  const last = placed.at(-1)
  return { placed, height: last ? last.y + last.height : 0 }
}
