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

export type Activity = 'idle' | 'timer' | 'call' | 'record' | 'done'

/** How big the pill is for what it shows: its width, height and corner radius. */
export function shape(activity: Activity, open: boolean) {
  if (activity === 'idle') return { w: 96, h: 32, r: 16 }
  if (activity === 'done' || !open) return { w: activity === 'done' ? 176 : 204, h: 36, r: 18 }
  return { w: 300, h: 88, r: 30 }
}

/** Seconds as minutes and seconds, `04:32`. */
export function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds))
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

/** How springy the pill is, from `bounce` 0 to 100: its stiffness and drag. */
export function springiness(bounce: number) {
  return { stiff: 420, drag: 44 - (bounce / 100) * 28 }
}
