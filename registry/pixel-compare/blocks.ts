/*
 * A picture as blocks that break up. Every block can split in four, each of
 * those in four again, three times over; the smallest ones then shrink away
 * and leave the photo. Each split is its own small spring, and a piece only
 * starts once the block it came from is mostly open (and a block only closes
 * once its pieces have), so a break runs down through the sizes like a crack
 * and runs back up the same way.
 */

/** Sizes of block: whole, half, quarter and eighth. */
export const LEVELS = 4

interface Level {
  cols: number
  rows: number
  /** How far open each block is: 0 whole, 1 split. It may spring a bit past. */
  open: Float32Array
  speed: Float32Array
  /** Each block's own nudge (-1..1), so the edge is never a straight row. */
  nudge: Float32Array
}

export type Blocks = Level[]

/** A nudge for a block, always the same for the same block. */
const nudgeOf = (level: number, i: number) => {
  const n = Math.sin((i + 1) * 12.9898 + (level + 1) * 78.233) * 43758.5453
  return (n - Math.floor(n)) * 2 - 1
}

export function makeBlocks(cols: number, rows: number): Blocks {
  return Array.from({ length: LEVELS }, (_, level) => {
    const c = cols << level
    const r = rows << level
    return {
      cols: c,
      rows: r,
      open: new Float32Array(c * r),
      speed: new Float32Array(c * r),
      nudge: Float32Array.from({ length: c * r }, (_, i) => nudgeOf(level, i)),
    }
  })
}

/**
 * Whether a block wants to be split. `x` is how far its middle is past the
 * middle of the band, in bands: the first size gives way at -0.5, the last at
 * 0.5, each block a little before or after its turn.
 */
export const wantsOpen = (level: number, x: number, nudge: number) => x + nudge * 0.16 > (level + 0.5) / LEVELS - 0.5

/** How far past the edges the band must go to leave one side alone. */
export const CLEAR = 0.7

/**
 * Move every split `dt` seconds on, with the band's middle at `front` and
 * `band` wide, both counted in whole blocks. Returns whether anything is
 * still moving. With `jump`, everything goes straight to where it is heading.
 */
export function step(blocks: Blocks, front: number, band: number, dt: number, jump = false): boolean {
  let moving = false
  // smallest first when closing matters, but one frame's lag is not seen
  for (let l = 0; l < LEVELS; l++) {
    const { cols, open, speed, nudge } = blocks[l]
    const above = blocks[l - 1]
    const below = blocks[l + 1]
    const size = 1 / (1 << l)
    for (let i = 0; i < open.length; i++) {
      const col = i % cols
      const row = (i - col) / cols
      let goal = wantsOpen(l, ((col + 0.5) * size - front) / band, nudge[i]) ? 1 : 0
      if (!jump) {
        // wait for the block it belongs to, and for its own pieces
        if (goal && above && above.open[(row >> 1) * above.cols + (col >> 1)] < 0.7) goal = 0
        if (!goal && below) {
          const first = row * 2 * below.cols + col * 2
          const pieces = [first, first + 1, first + below.cols, first + below.cols + 1]
          if (pieces.some((p) => below.open[p] > 0.3)) goal = 1
        }
      }
      if (jump) {
        open[i] = goal
        speed[i] = 0
        continue
      }
      const gap = goal - open[i]
      if (gap === 0 && speed[i] === 0) continue
      // no two springs quite alike
      const stiff = 300 * (1 + nudge[i] * 0.3)
      speed[i] += (gap * stiff - speed[i] * 21) * dt
      open[i] += speed[i] * dt
      if (Math.abs(goal - open[i]) < 0.004 && Math.abs(speed[i]) < 0.05) {
        open[i] = goal
        speed[i] = 0
      }
      moving = true
    }
  }
  return moving
}

/**
 * Where one of the four pieces (`dx`, `dy` are -1 or 1) sits while its block
 * opens: how far it drifts from its place, in pieces, its size and its turn.
 * Closed and open it is exactly in place, so there are never gaps at rest.
 */
export function pieceAt(open: number, dx: number, dy: number, nudge: number) {
  const loose = 4 * open * (1 - open)
  return {
    x: dx * loose * 0.16,
    y: dy * loose * (0.16 + nudge * 0.1),
    scale: 1 - loose * 0.2,
    turn: loose * (0.2 * dx * dy + nudge * 0.22),
  }
}

/** The average colour of every block of every size, as [r, g, b, r, g, b…]. */
export function averages(pixels: Uint8ClampedArray, w: number, h: number, blocks: Blocks, size: number) {
  const colours = blocks.map(({ open }) => new Float32Array(open.length * 3))
  const last = LEVELS - 1
  const small = size / (1 << last)
  const { cols, rows } = blocks[last]
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      // blocks that hang over the edge take the colour of what is inside
      const x0 = Math.min(w - 1, Math.floor(col * small))
      const y0 = Math.min(h - 1, Math.floor(row * small))
      const x1 = Math.min(w, Math.max(x0 + 1, Math.round((col + 1) * small)))
      const y1 = Math.min(h, Math.max(y0 + 1, Math.round((row + 1) * small)))
      const sum = [0, 0, 0]
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) sum[c] += pixels[(y * w + x) * 4 + c]
      const n = (x1 - x0) * (y1 - y0)
      colours[last].set(
        sum.map((s) => s / n),
        (row * cols + col) * 3,
      )
    }
  for (let l = last - 1; l >= 0; l--) {
    const { cols, rows } = blocks[l]
    const wide = cols * 2
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++)
        for (let c = 0; c < 3; c++) {
          const at = (row * 2 * wide + col * 2) * 3 + c
          const from = colours[l + 1]
          colours[l][(row * cols + col) * 3 + c] =
            (from[at] + from[at + 3] + from[at + wide * 3] + from[at + wide * 3 + 3]) / 4
        }
  }
  return colours
}
