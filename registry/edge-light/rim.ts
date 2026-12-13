/** A point on the edge of a card, and which way is out. */
export interface RimPoint {
  x: number
  y: number
  nx: number
  ny: number
}

/** The edge of a rounded card, clockwise from its top left, as `count` points evenly apart. */
export function rimOf(w: number, h: number, r: number, count: number): RimPoint[] {
  const flat = [w - 2 * r, h - 2 * r]
  const arc = (Math.PI / 2) * r
  const step = lengthOf(w, h, r) / count
  // the middle of each corner, in the order the edge goes round
  const corners = [
    [w - r, r],
    [w - r, h - r],
    [r, h - r],
    [r, r],
  ]
  return Array.from({ length: count }, (_, i) => {
    let s = i * step
    for (let side = 0; side < 4; side++) {
      const run = flat[side % 2]
      const [cx, cy] = corners[side]
      const out = -Math.PI / 2 + (side * Math.PI) / 2
      if (s <= run) {
        const back = run - s
        const [nx, ny] = [Math.cos(out), Math.sin(out)]
        // along the side, the corner is `back` ahead, at a right angle to `out`
        return { x: cx + nx * r + ny * back, y: cy + ny * r - nx * back, nx, ny }
      }
      s -= run
      if (s <= arc) {
        const turn = out + s / r
        const [nx, ny] = [Math.cos(turn), Math.sin(turn)]
        return { x: cx + nx * r, y: cy + ny * r, nx, ny }
      }
      s -= arc
    }
    return { x: r, y: 0, nx: 0, ny: -1 }
  })
}

export const lengthOf = (w: number, h: number, r: number) => 2 * (w + h - 4 * r) + 2 * Math.PI * r

/** How far it is from `a` to `b` round a loop `length` long, the short way; negative is backwards. */
export function wayTo(a: number, b: number, length: number): number {
  const gap = (((b - a) % length) + length) % length
  return gap > length / 2 ? gap - length : gap
}

/**
 * One step of an elastic edge: every point is pulled to where it is pushed and
 * to its neighbours, so a dent runs round as a wave. True while it still moves.
 */
export function ripple(at: Float32Array, speed: Float32Array, push: Float32Array, drag: number, dt: number): boolean {
  const n = at.length
  let most = 0
  for (let i = 0; i < n; i++) {
    const pull = at[(i + 1) % n] + at[(i - 1 + n) % n] - 2 * at[i]
    speed[i] += (pull * 42000 + (push[i] - at[i]) * 420 - speed[i] * drag) * dt
  }
  for (let i = 0; i < n; i++) {
    at[i] += speed[i] * dt
    most = Math.max(most, Math.abs(speed[i]) * 0.05, Math.abs(push[i] - at[i]) * 0.1)
  }
  return most > 0.02
}
