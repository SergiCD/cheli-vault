/** A value that moves like a spring: where it is and how fast it goes. */
export interface Spring {
  at: number
  speed: number
}

/** One step of a spring towards `goal`; returns whether it is still moving. */
export function pull(spring: Spring, goal: number, dt: number, stiff: number, drag: number) {
  spring.speed += ((goal - spring.at) * stiff - spring.speed * drag) * dt
  spring.at += spring.speed * dt
  if (Math.abs(goal - spring.at) > 0.001 || Math.abs(spring.speed) > 0.01) return true
  spring.at = goal
  spring.speed = 0
  return false
}

/** Read a list at any place, 0 to 1, in between its values. */
export function readAt(list: readonly number[], at: number) {
  const x = Math.max(0, Math.min(1, at)) * (list.length - 1)
  const i = Math.min(list.length - 2, Math.floor(x))
  return list[i] + (list[i + 1] - list[i]) * (x - i)
}

/** How many standard deviations hold the middle 50 % and 90 % of a normal guess. */
export const Z = { half: 0.674, most: 1.645 }

/**
 * The forecast seen from today: its middle line and, for each band, how far
 * above and below it reaches. The doubt grows with the square root of the
 * distance, `doubt` being one standard deviation a month ahead, as a share.
 */
export function forecast(today: number, months: readonly number[], doubt: number) {
  const middle = [today, ...months]
  const sigma = middle.map((value, k) => value * doubt * Math.sqrt(k))
  return {
    middle,
    half: sigma.map((s) => s * Z.half),
    most: sigma.map((s) => s * Z.most),
  }
}

/** A list of points as a soft SVG line. */
export function line(points: readonly (readonly [number, number])[]) {
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`
  for (let i = 1; i < points.length - 1; i++) {
    const [[x, y], [nx, ny]] = [points[i], points[i + 1]]
    d += `Q${x.toFixed(2)} ${y.toFixed(2)} ${((x + nx) / 2).toFixed(2)} ${((y + ny) / 2).toFixed(2)}`
  }
  const [x, y] = points[points.length - 1]
  return `${d}L${x.toFixed(2)} ${y.toFixed(2)}`
}

/** A band between two lines, as one closed SVG shape. */
export function band(top: readonly (readonly [number, number])[], bottom: readonly (readonly [number, number])[]) {
  const back = line([...bottom].reverse()).replace(/^M/, 'L')
  return `${line(top)}${back}Z`
}
