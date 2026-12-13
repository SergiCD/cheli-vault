/* A pen that lays ink. The nib is pulled along behind the hand on a short
   leash, so it draws a calm line out of a shaky one, and it leaves a dot every
   couple of pixels: thick where it went slowly, thin where it hurried. */

export interface Dot {
  x: number
  y: number
  /** Thickness of the line here, in pixels. */
  w: number
  /** When it was laid, in ms, to know how wet it still is. */
  born: number
}

export interface Pen {
  /** Where the hand is and where the nib is. */
  hand: { x: number; y: number; time: number }
  nib: { x: number; y: number }
  w: number
}

export interface Nib {
  /** The thickest line it draws, in pixels. */
  fat: number
  /** How short the leash is, 1 for none at all down to about 0.1. */
  leash: number
}

const STEP = 1.6
/** Speed, in px per ms, at which the line is at its thinnest. */
const HURRY = 2

export const nibOf = (pen: number, smooth: number): Nib => ({
  fat: 2 + (pen / 100) * 6,
  leash: 1 / (1 + (smooth / 100) * 7),
})

export function touch(x: number, y: number, time: number, nib: Nib): { pen: Pen; dot: Dot } {
  const w = nib.fat * 0.55
  return { pen: { hand: { x, y, time }, nib: { x, y }, w }, dot: { x, y, w, born: time } }
}

/** Move the hand to (x, y); returns the ink that lays and leaves `pen` there. */
export function draw(pen: Pen, x: number, y: number, time: number, nib: Nib): Dot[] {
  const from = pen.hand
  const far = Math.hypot(x - from.x, y - from.y)
  if (far === 0) return []
  const speed = far / Math.max(1, time - from.time)
  const want = nib.fat * (1 - 0.72 * Math.min(1, speed / HURRY) ** 0.7)
  const dots: Dot[] = []
  const steps = Math.ceil(far / STEP)
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    pen.nib.x += (from.x + (x - from.x) * t - pen.nib.x) * nib.leash
    pen.nib.y += (from.y + (y - from.y) * t - pen.nib.y) * nib.leash
    // the ink takes a moment to thin out or to pool
    pen.w += (want - pen.w) * 0.09
    dots.push({ x: pen.nib.x, y: pen.nib.y, w: pen.w, born: from.time + (time - from.time) * t })
  }
  pen.hand = { x, y, time }
  return dots
}

/** Lift the pen: the nib reaches the hand and the line tapers off. */
export function lift(pen: Pen, stroke: Dot[]): void {
  const { x, y, time } = pen.hand
  const far = Math.hypot(x - pen.nib.x, y - pen.nib.y)
  const steps = Math.ceil(far / STEP)
  const from = { ...pen.nib }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    stroke.push({ x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t, w: pen.w, born: time })
  }
  // a tap stays a dot
  if (stroke.length < 8) return
  const tail = Math.min(14, Math.floor(stroke.length / 3))
  for (let i = 0; i < tail; i++) stroke[stroke.length - 1 - i].w *= 0.3 + (0.7 * i) / tail
}

/** The box that holds the ink, or nothing if the paper is blank. */
export function boundsOf(strokes: readonly (readonly Dot[])[]) {
  const dots = strokes.flat()
  if (dots.length === 0) return null
  const xs = dots.map((d) => d.x)
  const ys = dots.map((d) => d.y)
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}
