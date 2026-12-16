/** Where the bubbles live, from the top left corner of the card. */
export const ROOM = { x: 0, y: 62, w: 300, h: 192 }
/** The middle of the button below. */
export const DOOR = { x: 150, y: 290 }
export const SIZE = 36
const GAP = 7

export interface Bubble {
  x: number
  y: number
  vx: number
  vy: number
  /** Its radius, how fast it changes and what it wants to be. */
  r: number
  vr: number
  size: number
  /** Where it would rather be. */
  home: { x: number; y: number }
  /** On its way in or out through the button: it touches nobody. */
  free: boolean
}

export const MIDDLE = { x: ROOM.x + ROOM.w / 2, y: ROOM.y + ROOM.h / 2 }

/** The chairs in the row, from left to right: a little closer when there are more. */
export function seats(count: number) {
  const step = count > 2 ? 86 : 100
  return Array.from({ length: count }, (_, i) => ({ x: MIDDLE.x + (i - (count - 1) / 2) * step, y: MIDDLE.y }))
}

/**
 * Who sits where. Without you, the others fill the row; with you, you take the
 * chair in the middle, the one right above the button you came out of.
 */
export function places(others: number, joined: boolean) {
  const all = seats(others + +joined)
  if (!joined) return { others: all, you: DOOR }
  const middle = Math.floor(all.length / 2)
  return { others: all.filter((_, i) => i !== middle), you: all[middle] }
}

export const bubble = (x: number, y: number, r = SIZE): Bubble => ({
  x,
  y,
  vx: 0,
  vy: 0,
  r,
  vr: 0,
  size: SIZE,
  home: MIDDLE,
  free: false,
})

/** One step of all of them: each one wants their own chair, and nobody gives it up for free. */
export function jostle(all: readonly Bubble[], dt: number) {
  for (const b of all) {
    b.vr += ((b.size - b.r) * 260 - b.vr * 17) * dt
    b.r = Math.max(0, b.r + b.vr * dt)
    // on the way in it bounces; in its chair it settles after one small sway
    const [k, drag] = b.free ? [90, 6] : [60, 11]
    b.vx += ((b.home.x - b.x) * k - b.vx * drag) * dt
    b.vy += ((b.home.y - b.y) * k - b.vy * drag) * dt
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i], all[j]]
      if (a.free || b.free) continue
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const far = Math.hypot(dx, dy) || 0.01
      const over = a.r + b.r + GAP - far
      if (over <= 0) continue
      const push = Math.min(over, 30) * 420 * dt
      a.vx -= (dx / far) * push
      a.vy -= (dy / far) * push
      b.vx += (dx / far) * push
      b.vy += (dy / far) * push
    }
  for (const b of all) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.free) continue
    const wall = (at: number, low: number, high: number) => (at < low ? low - at : at > high ? high - at : 0)
    b.vx += wall(b.x, ROOM.x + b.r + 8, ROOM.x + ROOM.w - b.r - 8) * 400 * dt
    b.vy += wall(b.y, ROOM.y + b.r, ROOM.y + ROOM.h - b.r) * 400 * dt
  }
}

/** The first places, already settled. */
export function gather(count: number) {
  return places(count, false).others.map(({ x, y }) => ({ ...bubble(x, y), home: { x, y } }))
}

/** The one talking now, or -1 if nobody stands out. */
export function loudest(levels: readonly number[], floor = 0.12) {
  const top = Math.max(...levels)
  return top > floor ? levels.indexOf(top) : -1
}
