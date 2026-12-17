// The physics behind the headline's three verbs. Each function returns the
// frames of one movement, sampled from the real motion (gravity, springs) and
// measured in ems, so it scales with the text.

export interface Pose {
  /** Height over the line, in ems: negative is up. */
  y: number
  sx: number
  sy: number
}

export interface Move {
  frames: Pose[]
  /** Seconds. */
  duration: number
}

const FPS = 60
const REST: Pose = { y: 0, sx: 1, sy: 1 }
/** Ems per second squared. Stronger than real, so letters feel small and dense. */
const GRAVITY = 22

/** A spring let go at 1 that settles on 0. */
const ring = (t: number, speed: number, drag: number) => Math.exp(-drag * t) * Math.cos(speed * t)

function sample(duration: number, at: (t: number) => Pose): Move {
  const count = Math.ceil(duration * FPS)
  const frames = Array.from({ length: count + 1 }, (_, i) => at((i / count) * duration))
  frames[0] = REST
  frames[count] = REST
  return { frames, duration }
}

/** When the heavy word hits the line, in seconds. */
const LIFT = 0.26
const HEIGHT = 0.3
export const IMPACT = LIFT + Math.sqrt((2 * HEIGHT) / GRAVITY)

/** Weigh: lifted with effort, dropped, and squashed flat by its own weight. */
export function weigh(): Move {
  return sample(IMPACT + 0.75, (t) => {
    if (t < LIFT) {
      const up = Math.sin(((t / LIFT) * Math.PI) / 2)
      return { y: -HEIGHT * up, sx: 1 - 0.03 * up, sy: 1 + 0.05 * up }
    }
    if (t < IMPACT) {
      const fall = t - LIFT
      return { y: -HEIGHT + (GRAVITY * fall * fall) / 2, sx: 0.97, sy: 1.05 }
    }
    const hit = ring(t - IMPACT, 17, 8)
    return { y: 0, sx: 1 + 0.09 * hit, sy: 1 - 0.34 * hit }
  })
}

/** Bounce: three hops, each a third as high, flattening a little on the line. */
export function bounce(height = 0.32): Move {
  const hops: { from: number; air: number; height: number }[] = []
  let clock = 0
  for (let h = height; h > 0.01; h *= 0.3) {
    const air = 2 * Math.sqrt((2 * h) / GRAVITY)
    hops.push({ from: clock, air, height: h })
    clock += air
  }
  return sample(clock + 0.12, (t) => {
    const hop = hops.find((one) => t < one.from + one.air)
    if (!hop) return REST
    // 0 on the line, 1 at the top.
    const x = (t - hop.from) / hop.air
    const up = 4 * x * (1 - x)
    const flat = Math.max(0, 1 - up * 5) * (hop.height / height) * 0.22
    return { y: -hop.height * up, sx: 1 + flat * 0.7, sy: 1 - flat }
  })
}

/** Stretch: pulled sideways by its end, then let go. */
export function stretch(): Move {
  const pull = 0.34
  return sample(pull + 0.9, (t) => {
    const s = t < pull ? Math.sin(((t / pull) * Math.PI) / 2) : ring(t - pull, 21, 6)
    return { y: 0, sx: 1 + 0.2 * s, sy: 1 - 0.14 * s }
  })
}

/** The frames as the browser's own animation wants them. */
export function keyframes(move: Move): Keyframe[] {
  return move.frames.map(({ y, sx, sy }) => ({
    transform: `translateY(${y.toFixed(4)}em) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
  }))
}
