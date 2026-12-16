/** A value that moves like a spring: where it is and how fast it goes. */
export interface Spring {
  at: number
  speed: number
}

/** One step of a spring towards `goal`; returns whether it is still moving. */
export function pull(spring: Spring, goal: number, dt: number, stiff: number, drag: number) {
  spring.speed += ((goal - spring.at) * stiff - spring.speed * drag) * dt
  spring.at += spring.speed * dt
  if (Math.abs(goal - spring.at) > 0.0002 || Math.abs(spring.speed) > 0.002) return true
  spring.at = goal
  spring.speed = 0
  return false
}

/** Where each part ends, from 0 to 1: the last one always ends at 1. */
export function edges(shares: readonly number[]) {
  let at = 0
  return shares.map((share) => (at += share))
}

/** How far the edge after part `i` can go, keeping every part at least `least`. */
export function limits(shares: readonly number[], i: number, least: number) {
  const start = i ? edges(shares)[i - 1] : 0
  const after = shares.length - 1 - i
  return [start + least, 1 - after * least] as const
}

/**
 * Move the edge after part `i` to `to`. Part `i` grows or shrinks, the parts
 * before it stay, and the parts after it share what is left in proportion,
 * none smaller than `least`.
 */
export function resize(shares: readonly number[], i: number, to: number, least: number) {
  const [low, high] = limits(shares, i, least)
  const edge = Math.max(low, Math.min(high, to))
  const start = i ? edges(shares)[i - 1] : 0
  const after = shares.slice(i + 1)
  // what the later parts hold above their minimum, before and after
  const spare = after.reduce((sum, share) => sum + share, 0) - after.length * least
  const left = 1 - edge - after.length * least
  return [
    ...shares.slice(0, i),
    edge - start,
    ...after.map((share) => least + (spare > 0 ? ((share - least) / spare) * left : left / after.length)),
  ]
}

/** Whole percentages that add up to 100, rounding the biggest remainders up. */
export function percents(shares: readonly number[]) {
  const raw = shares.map((share) => share * 100)
  const whole = raw.map(Math.floor)
  let missing = 100 - whole.reduce((a, b) => a + b, 0)
  raw
    .map((value, i) => ({ i, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .forEach(({ i }) => {
      if (missing-- > 0) whole[i]++
    })
  return whole
}

/** Past a limit, the edge still gives a little, like rubber. */
export function rubber(to: number, low: number, high: number) {
  if (to < low) return low - (low - to) * 0.22
  if (to > high) return high + (to - high) * 0.22
  return to
}

/** Which part a point of the bar belongs to, from where each part ends (0 to 1). */
export function partAt(at: number, ends: readonly number[]) {
  const i = ends.findIndex((end) => at < end)
  return i < 0 ? ends.length - 1 : i
}

/**
 * How tall a mark stands, `far` pixels from the nearest edge: the ones right
 * at an edge sink almost to a dot, so the edge reads as a soft valley.
 */
export function valley(far: number) {
  const t = Math.max(0, Math.min(1, (far - 1.5) / 7.5))
  return 0.14 + 0.86 * t * t * (3 - 2 * t)
}

/** How much a mark rises, `off` pixels from the hand: most under it, fading to the sides. */
export const bump = (off: number, height: number, reach = 16) => height * Math.exp(-(off * off) / (2 * reach * reach))
