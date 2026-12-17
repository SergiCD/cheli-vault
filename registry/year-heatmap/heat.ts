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

/** One day on the calendar: its month, and its column (Monday first) and row in that month. */
export interface Day {
  date: Date
  month: number
  col: number
  row: number
}

/** Every day of `year`, laid out month by month, weeks starting on Monday. */
export function calendar(year: number): Day[] {
  const days: Day[] = []
  for (
    let date = new Date(year, 0, 1);
    date.getFullYear() === year;
    date = new Date(year, date.getMonth(), date.getDate() + 1)
  ) {
    const first = (new Date(year, date.getMonth(), 1).getDay() + 6) % 7
    const col = (date.getDay() + 6) % 7
    days.push({ date, month: date.getMonth(), col, row: Math.floor((date.getDate() - 1 + first) / 7) })
  }
  return days
}

/**
 * The shade of each value, 0 for nothing and 1 to 4 by quarters of the
 * biggest, so one huge day does not wash out the rest.
 */
export function levels(values: readonly number[]) {
  const top = Math.max(...values, 0)
  return values.map((value) => (value <= 0 ? 0 : Math.min(4, Math.ceil((value / top) * 4))))
}

/** The longest run of days with something, and the run that ends on the last day. */
export function streaks(values: readonly number[]) {
  let longest = 0
  let run = 0
  for (const value of values) {
    run = value > 0 ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return { longest, current: run }
}

/**
 * The day closest to a point, among the days of the month the point is in.
 * `box` gives each day's centre.
 */
export function dayAt(days: readonly { x: number; y: number; month: number }[], x: number, y: number, month: number) {
  let best = -1
  let far = Infinity
  days.forEach((day, i) => {
    if (day.month !== month) return
    const d = (day.x - x) ** 2 + (day.y - y) ** 2
    if (d < far) {
      far = d
      best = i
    }
  })
  return best
}
