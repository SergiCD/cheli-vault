/* The geometry of the pile: where each print rests, and how far it has to
   travel to clear the others before it can slide back in underneath. */

export const CARD = { w: 196, h: 252 }

export interface Pose {
  x: number
  y: number
  /** Turn, in degrees. */
  turn: number
  scale: number
}

// how crooked each print was dropped; it keeps its own for life
const DROPPED = [-4, 7, -10, 5, -7, 11, -3, 8]

/** The lean of print `i`, in degrees. */
export const leanOf = (i: number) => DROPPED[i % DROPPED.length]

/**
 * Where a print rests, `depth` places below the top. The top one lies almost
 * straight; the rest slide towards the side they lean to, and `open` (0..1)
 * spreads them so you can see what is coming.
 */
export function restOf(depth: number, lean: number, open = 0): Pose {
  if (depth === 0) return { x: 0, y: 0, turn: lean * 0.3, scale: 1 }
  const side = Math.sign(lean) || 1
  // past the fourth they all hide under the same spot
  const d = Math.min(depth, 4)
  return {
    x: side * (11 + d * 6) * (1 + open * 0.9),
    y: -d * 5 * (1 + open * 0.6),
    turn: lean * (1 + open * 0.35),
    scale: 1 - d * 0.02,
  }
}

/** The point, going (dx, dy) from the pile, where a print no longer covers it. */
export function clearOf(dx: number, dy: number): { x: number; y: number } {
  const far = Math.hypot(dx, dy)
  if (far === 0) return { x: CARD.w + 14, y: 0 }
  const [ux, uy] = [dx / far, dy / far]
  const way = 1 / Math.max(Math.abs(ux) / (CARD.w + 14), Math.abs(uy) / (CARD.h + 14))
  return { x: ux * way, y: uy * way }
}

/** The order once the top print goes to the bottom, or the bottom one comes up. */
export function turnOver(order: readonly number[], way: 1 | -1 = 1): number[] {
  return way === 1 ? [...order.slice(1), order[0]] : [order[order.length - 1], ...order.slice(0, -1)]
}
