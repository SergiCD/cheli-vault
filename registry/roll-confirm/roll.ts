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

/**
 * The spokes: three bars across the wheel, turned by `turn`. As `tick` goes to
 * 1, two of them become the legs of a tick and the third one is gone.
 */
export function spokes(turn: number, tick: number) {
  return [0, 1, 2].map((i) => {
    const angle = turn + (i * Math.PI) / 3
    const [x, y] = [Math.cos(angle) * 14, Math.sin(angle) * 14]
    const to = TICK[i] ?? [0, 0, 0, 0]
    const bar = [-x, -y, x, y]
    // whichever end is nearer to the leg's start, so no bar crosses over
    if (TICK[i] && Math.hypot(x - to[0], y - to[1]) < Math.hypot(-x - to[0], -y - to[1])) bar.reverse()
    const ends = bar[0] === -x ? bar : [x, y, -x, -y]
    return ends.map((v, k) => v + (to[k] - v) * tick)
  })
}
