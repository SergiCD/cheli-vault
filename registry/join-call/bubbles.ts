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

/** One step of all of them: everyone wants the middle, and nobody gives up their place for free. */
export function jostle(all: readonly Bubble[], dt: number) {
  for (const b of all) {
    b.vr += ((b.size - b.r) * 260 - b.vr * 17) * dt
    b.r = Math.max(0, b.r + b.vr * dt)
    const [kx, ky] = b.free ? [90, 90] : [13, 30]
    b.vx += ((b.home.x - b.x) * kx - b.vx * 6) * dt
    b.vy += ((b.home.y - b.y) * ky - b.vy * 6) * dt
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
  const all = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + 0.5
    return bubble(MIDDLE.x + Math.cos(angle) * 60, MIDDLE.y + Math.sin(angle) * 36)
  })
  for (let i = 0; i < 900; i++) jostle(all, 1 / 120)
  return all
}

/** The one talking now, or -1 if nobody stands out. */
export function loudest(levels: readonly number[], floor = 0.12) {
  const top = Math.max(...levels)
  return top > floor ? levels.indexOf(top) : -1
}
