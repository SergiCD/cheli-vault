/** The track, and the wheel that rolls along it. */
export const TRACK = { w: 300, h: 64 }
export const PAD = 6
export const RADIUS = (TRACK.h - PAD * 2) / 2
/** How far the middle of the wheel travels. */
export const RUN = TRACK.w - TRACK.h

/** A wheel that does not slip: how much it has turned, in radians. */
export const turnAt = (x: number) => x / RADIUS

/**
 * A letter as the wheel comes: it leans away when it is near, and lies flat
 * once it is under it. `gap` is from the front of the wheel to the letter.
 */
export function squash(gap: number) {
  const near = Math.max(0, Math.min(1, 1 - gap / 34))
  const under = Math.max(0, Math.min(1, -gap / 16))
  return { lean: near * (1 - under) * -20, push: near * (1 - under) * 5, tall: 1 - under, seen: 1 - under ** 2 }
}

/** Let go at `x`, moving at `speed`: does it have what it takes to arrive? */
export const arrives = (x: number, speed: number) => x + speed * 0.16 > RUN * 0.86

/** The legs of the tick, from the middle of the wheel. */
const TICK = [
  [-8.5, 0.5, -2.5, 6.5],
  [-2.5, 6.5, 8.5, -5.5],
]

/** The arrow that says which way: its lower barb, its shaft and its upper barb. */
const ARROW = [
  [2, 6, 8, 0],
  [-8, 0, 8, 0],
  [2, -6, 8, 0],
]

/**
 * The arrow on the wheel. As `tick` goes to 1 it folds into a tick: the lower
 * barb becomes the short leg, the shaft tips over into the long one and the
 * upper barb draws back into the tip.
 */
export function arrow(tick: number) {
  const goals = [TICK[0], TICK[1], [8.5, -5.5, 8.5, -5.5]]
  return ARROW.map((from, i) => from.map((v, k) => v + (goals[i][k] - v) * tick))
}

/** A mark near the rim: the arrow stays upright, so this is what shows it rolls. */
export function notch(turn: number) {
  const angle = turn - Math.PI / 2
  return { x: Math.cos(angle) * 17.5, y: Math.sin(angle) * 17.5 }
}
