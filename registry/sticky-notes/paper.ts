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

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/**
 * How far a held note tilts, in degrees. Held off-centre it hangs from the
 * finger (a corner grab turns it most), and moving it sideways makes the
 * loose end trail behind. `grab` is where it is held, from its centre, in
 * halves of its size (-1 to 1); `speed` is how fast it moves sideways, in
 * pixels a second; `swing` is 0 to 100.
 */
export function tilt(grab: { x: number; y: number }, speed: number, swing: number) {
  const strength = swing / 100
  const hang = grab.x * grab.y * 16
  // held at the top, the bottom trails; held at the bottom, the top does
  const trail = speed * 0.022 * (clamp(-grab.y, -1, 1) * 0.75 + 0.25)
  return clamp((hang + trail) * strength, -20, 20)
}

/**
 * One step of a thrown note along one axis: it slides, slows down, and
 * bounces softly off the edges at `low` and `high`.
 */
export function slide(at: number, speed: number, low: number, high: number, dt: number) {
  let next = at + speed * dt
  let after = speed * Math.exp(-5.5 * dt)
  if (next < low) {
    next = low
    after = Math.abs(after) * 0.42
  } else if (next > high) {
    next = high
    after = -Math.abs(after) * 0.42
  }
  return { at: next, speed: Math.abs(after) < 4 ? 0 : after }
}

/** Turns a point from the page around a note's centre into the note's own frame, undoing its tilt. */
export function unturn(x: number, y: number, degrees: number) {
  const a = (-degrees * Math.PI) / 180
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
}

/** Turns a point in a note's own frame into the page, around its centre. */
export function turn(x: number, y: number, degrees: number) {
  return unturn(x, y, -degrees)
}
