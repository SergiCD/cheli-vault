/** A value that moves like a spring: where it is and how fast it goes. */
export interface Spring {
  at: number
  speed: number
}

/**
 * One step of a spring towards `goal`. Returns whether it is still moving;
 * once it is still, it lands exactly on the goal.
 */
export function pull(spring: Spring, goal: number, dt: number, stiff: number, drag: number) {
  spring.speed += ((goal - spring.at) * stiff - spring.speed * drag) * dt
  spring.at += spring.speed * dt
  if (Math.abs(goal - spring.at) > 0.0005 || Math.abs(spring.speed) > 0.005) return true
  spring.at = goal
  spring.speed = 0
  return false
}

/**
 * How wide each bar wants to be, as a weight: the touched one swells and the
 * two beside it a little, so the rest are pushed aside and grow thinner.
 * `swell` is 0 to 100.
 */
export function weights(count: number, touched: number | null, swell: number) {
  const fat = 1 + (swell / 100) * 3.2
  return Array.from({ length: count }, (_, i) => {
    if (touched === null) return 1
    const far = Math.abs(i - touched)
    return far === 0 ? fat : far === 1 ? 1 + (fat - 1) * 0.18 : 1
  })
}

/** Where each bar starts and how wide it is, sharing `width` with a `gap` between bars. */
export function lay(weights: readonly number[], width: number, gap: number) {
  const room = width - gap * (weights.length - 1)
  const sum = weights.reduce((a, b) => a + b, 0)
  let x = 0
  return weights.map((weight) => {
    const w = (weight / sum) * room
    const bar = { x, w }
    x += w + gap
    return bar
  })
}

/** Which bar is under `x`, counting the gap after a bar as part of it. */
export function barAt(bars: readonly { x: number; w: number }[], x: number) {
  let under = 0
  bars.forEach((bar, i) => {
    if (x >= bar.x) under = i
  })
  return under
}

/** How tall each value is, 0 to 1, against the biggest. */
export const heights = (values: readonly number[]) => {
  const top = Math.max(...values, 0) || 1
  return values.map((value) => Math.max(0, value) / top)
}
