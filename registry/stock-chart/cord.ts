/** How many points the cord has, whatever the series it draws. */
export const POINTS = 81

/** A cord: the height of every point, 0 (bottom) to 1 (top), and how fast it moves. */
export interface Cord {
  up: number[]
  speed: number[]
}

export const slack = (up: readonly number[]): Cord => ({ up: [...up], speed: up.map(() => 0) })

/** Read a list at any place, 0 to 1, in between its values. */
export function readAt(list: readonly number[], at: number) {
  const x = Math.max(0, Math.min(1, at)) * (list.length - 1)
  const i = Math.min(list.length - 2, Math.floor(x))
  return list[i] + (list[i + 1] - list[i]) * (x - i)
}

/** A series as the heights of the cord, with some air above and below. */
export function shape(series: readonly number[]) {
  const [low, high] = [Math.min(...series), Math.max(...series)]
  const tall = high - low || 1
  return {
    up: Array.from({ length: POINTS }, (_, i) => (readAt(series, i / (POINTS - 1)) - low) / tall),
    /** Where the first value lies: the line the rest is measured against. */
    base: (series[0] - low) / tall,
  }
}

/**
 * One step of the cord towards its shape. Each point pulls its neighbours, so
 * a change travels along it and it trembles before it is tight. Only the
 * points within `reach` of `from` (both in points) have been let go.
 */
export function tighten(
  cord: Cord,
  goal: readonly number[],
  dt: number,
  { drag = 9, from = 0, reach = Infinity } = {},
) {
  const off = cord.up.map((up, i) => up - goal[i])
  let moving = reach < Math.max(from, goal.length - from)
  for (let i = 0; i < goal.length; i++) {
    if (Math.abs(i - from) > reach) continue
    // the ends are free, so they mirror themselves
    const pull = (off[i - 1] ?? off[i]) + (off[i + 1] ?? off[i]) - 2 * off[i]
    cord.speed[i] += (-off[i] * 210 + pull * 5200 - cord.speed[i] * drag) * dt
    cord.up[i] += cord.speed[i] * dt
    if (Math.abs(off[i]) > 0.0008 || Math.abs(cord.speed[i]) > 0.012) moving = true
  }
  return moving
}

/** The cord as a soft SVG line. */
export function draw(up: readonly number[], width: number, yOf: (up: number) => number) {
  const step = width / (up.length - 1)
  let d = `M0 ${yOf(up[0]).toFixed(2)}`
  for (let i = 1; i < up.length - 1; i++) {
    const [y, next] = [yOf(up[i]), yOf(up[i + 1])]
    d += `Q${(i * step).toFixed(2)} ${y.toFixed(2)} ${((i + 0.5) * step).toFixed(2)} ${((y + next) / 2).toFixed(2)}`
  }
  return `${d}L${width} ${yOf(up[up.length - 1]).toFixed(2)}`
}
