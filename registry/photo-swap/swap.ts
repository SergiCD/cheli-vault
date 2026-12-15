/** The stage: the big photo above, its slots below. */
export const STAGE = { w: 264, h: 358 }
export const FRAME = { w: 264, h: 288 }
const GAP = 8

export interface Place {
  /** The middle. */
  x: number
  y: number
  w: number
  h: number
  /** Corner radius. */
  r: number
}

export const frame = (): Place => ({ x: FRAME.w / 2, y: FRAME.h / 2, ...FRAME, r: 30 })

/** One of the small ones, in a row that always fills the width. */
export function slot(index: number, count: number): Place {
  const size = Math.min(58, (STAGE.w - GAP * (count - 1)) / count)
  const left = (STAGE.w - (size * count + GAP * (count - 1))) / 2
  return { x: left + size / 2 + index * (size + GAP), y: STAGE.h - 29, w: size, h: size, r: 17 }
}

/** Somewhere between two places: 0 is `a`, 1 is `b`. */
export function between(a: Place, b: Place, p: number): Place {
  const mix = (from: number, to: number) => from + (to - from) * p
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), w: mix(a.w, b.w), h: mix(a.h, b.h), r: mix(a.r, b.r) }
}

/** How far a photo has been taken on its way from its slot up to the frame, 0 to 1. */
export function wayUp(from: Place, x: number, y: number) {
  const to = frame()
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  return Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)))
}

/**
 * The big photo stepping aside: it goes down to its slot by the far side of
 * the one coming up, so they never cross.
 */
export function stepAside(home: Place, p: number, from: Place): Place {
  const place = between(frame(), home, p)
  const side = Math.sign(home.x - from.x) || 1
  return { ...place, x: place.x + side * Math.sin(p * Math.PI) * 46 }
}
