export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where a window and its slot are, and how far the window has gone in. */
export interface Pour {
  from: Box
  to: Box
  /** The sides closing into a funnel: 0 a straight window, 1 all funnel; below 0 it flares. */
  neck: number
  /** The top following down the funnel: 0 in its place, 1 inside the slot. */
  sink: number
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** The height the window covers now: its foot reaches the slot before its head leaves. */
export function spanOf({ from, to, neck, sink }: Pour): { top: number; bottom: number } {
  // flaring, the foot only lifts a little
  const foot = neck < 0 ? neck * 0.12 : neck
  return { top: mix(from.y, to.y, sink), bottom: mix(from.y + from.h, to.y + to.h, foot) }
}

/** Left side and width of the window at a given height. */
export function rowAt(y: number, { from, to, neck }: Pour): { x: number; w: number } {
  const t = Math.min(1, Math.max(0, (y - from.y) / (to.y - from.y)))
  // flat at both ends, so it leaves the window and enters the slot without a corner
  const way = t * t * t * (t * (t * 6 - 15) + 10) * neck
  return { x: mix(from.x, to.x, way), w: mix(from.w, to.w, way) }
}
