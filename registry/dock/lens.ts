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

/** The room the dock gives each icon: its size, the gap between icons and the divider before the last one. */
export interface Row {
  size: number
  gap: number
  /** The padding at each end. */
  pad: number
  /** The width the divider takes, margins included. */
  divider: number
}

/** Where the centre of each icon sits when nothing is magnified, from the dock's left edge. */
export function centres(count: number, row: Row) {
  return Array.from({ length: count }, (_, i) => {
    const past = i === count - 1 ? row.divider : 0
    return row.pad + i * (row.size + row.gap) + past + row.size / 2
  })
}

/** How wide the dock is at rest. */
export const restWidth = (count: number, row: Row) =>
  row.pad * 2 + count * row.size + (count - 1) * row.gap + row.divider

/**
 * How much each icon grows, 1 at rest, under a pointer at `x` (null when
 * there is none). Icons swell along a cosine that fades to nothing `reach`
 * pixels away, so the lens has no edge. `magnify` is 0 to 100.
 */
export function lens(rest: readonly number[], x: number | null, magnify: number, reach: number) {
  const most = (magnify / 100) * 0.95
  return rest.map((centre) => {
    if (x === null) return 1
    const far = Math.abs(x - centre)
    if (far >= reach) return 1
    return 1 + most * (0.5 + 0.5 * Math.cos((far / reach) * Math.PI))
  })
}

/** The centre of each icon once they have their sizes, from the dock's left edge. */
export function place(sizes: readonly number[], row: Row) {
  let x = row.pad
  return sizes.map((size, i) => {
    if (i === sizes.length - 1) x += row.divider
    const centre = x + size / 2
    x += size + row.gap
    return centre
  })
}
