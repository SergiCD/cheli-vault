/* The track the cards ride on: a line that runs away from you, and a way back
   that swings out to the left and round behind. Going along it never ends. */

export interface Pose {
  x: number
  y: number
  /** Turn round the vertical axis, in degrees; more than 80 is almost edge on. */
  turn: number
  scale: number
  /** 1 at the front, 0 for a card too far back to see. */
  light: number
  /** Over the rest, or under them. */
  above: boolean
}

const LEAN = -14
/** How many cards you can see behind the front one. */
const SEEN = 4

/**
 * How far card `i` of `count` is from the front when the loop stands at `at`:
 * 0 is the front, 1 the next one, and from 0 down to -1 it is on its way round.
 */
export function placeOf(i: number, at: number, count: number): number {
  const turn = (((i - at) % count) + count) % count
  return turn > count - 1 ? turn - count : turn
}

function inLine(place: number): Pose {
  const d = Math.min(place, SEEN + 1)
  return {
    x: 34 * d - 3 * d * d,
    y: -19 * d + 1.2 * d * d,
    turn: LEAN,
    scale: 1 / (1 + d * 0.13),
    light: Math.min(1, Math.max(0, SEEN + 0.6 - d)),
    above: false,
  }
}

export function poseOf(place: number, count: number): Pose {
  if (place >= 0) return inLine(place)
  // the way round: out to the side, edge on, and in at the back
  const t = -place
  const last = inLine(count - 1)
  const ease = t * t * (3 - 2 * t)
  const out = Math.sin(Math.PI * t)
  return {
    x: last.x * ease - 172 * out,
    y: last.y * ease + 10 * out,
    turn: LEAN - 62 * out,
    scale: 1 + (last.scale - 1) * ease + 0.05 * out * (1 - t),
    light: t < 0.5 ? 1 : 1 + (last.light - 1) * ((t - 0.5) * 2),
    above: t < 0.5,
  }
}

/** The card a throw ends on: never more than three away. */
export function landOn(at: number, speed: number): number {
  return Math.round(at + Math.max(-3, Math.min(3, speed * 0.22)))
}
