/** A value that moves like a spring: where it is and how fast it goes. */
export interface Spring {
  at: number
  speed: number
}

/** One step of a spring towards `goal`; returns whether it is still moving. */
export function pull(spring: Spring, goal: number, dt: number, stiff: number, drag: number) {
  spring.speed += ((goal - spring.at) * stiff - spring.speed * drag) * dt
  spring.at += spring.speed * dt
  if (Math.abs(goal - spring.at) > 0.002 || Math.abs(spring.speed) > 0.02) return true
  spring.at = goal
  spring.speed = 0
  return false
}

/** A piece of the ring, in radians from twelve o'clock, clockwise. */
export interface Slice {
  start: number
  end: number
  mid: number
  share: number
}

const TURN = Math.PI * 2

/** Cut the ring in pieces as big as the values, with a gap of `gap` radians between them. */
export function slices(values: readonly number[], gap: number): Slice[] {
  const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1
  let at = 0
  return values.map((value) => {
    const share = Math.max(0, value) / total
    const start = at + gap / 2
    const end = Math.max(start, at + share * TURN - gap / 2)
    at += share * TURN
    return { start, end, mid: (start + end) / 2, share }
  })
}

/** A point at `angle` (from twelve o'clock, clockwise) and `radius` from the centre. */
export const polar = (angle: number, radius: number) => [Math.sin(angle) * radius, -Math.cos(angle) * radius] as const

/** An arc of the ring as an SVG path around (0, 0). */
export function arc(start: number, end: number, radius: number) {
  const [x0, y0] = polar(start, radius)
  const [x1, y1] = polar(end, radius)
  const large = end - start > Math.PI ? 1 : 0
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${radius} ${radius} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

/** Which piece is at a point around the centre, or null off the ring. */
export function sliceAt(pieces: readonly Slice[], x: number, y: number, inner: number, outer: number) {
  const radius = Math.hypot(x, y)
  if (radius < inner || radius > outer) return null
  const angle = (Math.atan2(x, -y) + TURN) % TURN
  // each piece owns half of the gap on either side
  let under = 0
  pieces.forEach((piece, i) => {
    if (i && angle >= (pieces[i - 1].end + piece.start) / 2) under = i
  })
  return under
}

/**
 * How far a piece comes out when pulled `by` pixels along its direction: all
 * the way up to `rest`, then it stretches like rubber, and it hardly goes in.
 */
export function stretch(by: number, rest: number) {
  if (by < 0) return by * 0.15
  if (by < rest) return by
  return rest + (by - rest) * 0.3
}
