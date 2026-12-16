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

/** How many toasts still show behind the front one when the stack is closed. */
export const PEEK = 3

/**
 * Where the toast `index` places from the front (0) sits: how far up, how
 * big and how visible. Closed, the ones behind peek out above, smaller and
 * fainter; open, they line up as a list.
 */
export function slot(index: number, open: boolean, height: number, gap: number) {
  if (open) return { y: 0 - index * (height + gap), scale: 1, opacity: 1 }
  const shown = index < PEEK
  return {
    y: 0 - Math.min(index, PEEK) * 10,
    scale: 1 - Math.min(index, PEEK) * 0.055,
    opacity: shown ? 1 - index * 0.18 : 0,
  }
}

/**
 * Whether a swipe throws the toast away: far enough, or fast enough the same
 * way it went.
 */
export function thrown(dx: number, speed: number) {
  return Math.abs(dx) > 96 || (Math.abs(speed) > 520 && Math.sign(speed) === Math.sign(dx))
}

/** Beyond `limit`, a drag gives less and less, like pulling on rubber. */
export function rubber(dx: number, limit: number) {
  const far = Math.abs(dx)
  if (far <= limit) return dx
  return Math.sign(dx) * (limit + (far - limit) * 0.35)
}
