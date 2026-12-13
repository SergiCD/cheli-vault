/* The water under the slider: a row of points, each tied to its neighbours
   like beads on a string. Push one and the bump sets off along the row, comes
   back from the far end and dies away. Places go from 0, the left end, to 1. */

export interface Water {
  /** How far each point is above its level, in pixels. */
  up: Float32Array
  /** How fast it is rising, in pixels a second. */
  rise: Float32Array
}

/** How much of the row a wave covers in a second. */
const PACE = 1.25
/** Pulls every point back to its level, so the water never settles off it. */
const LEVEL = 26
/** Half the width of the hull, as a share of the row. */
const HULL = 0.055
/** The longest step the sums stand, for 64 points and fewer. */
export const STEP = 1 / 240

export const still = (count: number): Water => ({ up: new Float32Array(count), rise: new Float32Array(count) })

/** One step on. `calm` is how quickly it dies away, 1 or so for long waves. */
export function flow({ up, rise }: Water, dt: number, calm: number): void {
  const last = up.length - 1
  const pull = (PACE * last) ** 2
  for (let i = 0; i <= last; i++) {
    // the ends have no neighbour beyond, and that is what sends a wave back
    const left = up[Math.max(0, i - 1)]
    const right = up[Math.min(last, i + 1)]
    rise[i] += ((left + right - 2 * up[i]) * pull - up[i] * LEVEL - rise[i] * calm) * dt
  }
  for (let i = 0; i <= last; i++) up[i] += rise[i] * dt
}

/** The hull moves at `speed` through the water: up ahead of it, down behind. */
export function plough({ rise }: Water, at: number, speed: number, dt: number): void {
  const last = rise.length - 1
  for (let i = 0; i <= last; i++) {
    const d = (i / last - at) / HULL
    rise[i] += speed * d * Math.exp(-d * d * 0.5) * dt
  }
}

/** Something lands in the water, or leaves it with `force` below zero. */
export function splash({ rise }: Water, at: number, force: number): void {
  const last = rise.length - 1
  for (let i = 0; i <= last; i++) {
    const d = (i / last - at) / HULL
    rise[i] -= force * Math.exp(-d * d * 0.5)
  }
}

/** How high the water is at any place, between points too. */
export function heightAt({ up }: Water, at: number): number {
  const place = Math.max(0, Math.min(1, at)) * (up.length - 1)
  const i = Math.min(up.length - 2, Math.floor(place))
  return up[i] + (up[i + 1] - up[i]) * (place - i)
}

/** Whether you could still see it move. */
export const isCalm = ({ up, rise }: Water): boolean =>
  up.every((height, i) => Math.abs(height) < 0.12 && Math.abs(rise[i]) < 1.2)

/** The same water with another number of points. */
export function resample(water: Water, count: number): Water {
  const next = still(count)
  for (let i = 0; i < count; i++) next.up[i] = heightAt(water, i / (count - 1))
  return next
}
