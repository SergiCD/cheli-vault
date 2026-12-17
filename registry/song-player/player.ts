/** The stage, and the card in its two sizes: `open` 0 is the small player, 1 the big one. */
export const STAGE = { w: 320, h: 412 }

export interface Spring {
  at: number
  speed: number
}

/** Move a spring towards its goal; true while it still has way to go. */
export function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.001) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) > rest || Math.abs(s.speed) > rest * 10) return true
  s.at = goal
  s.speed = 0
  return false
}

const mix = (small: number, big: number, open: number) => small + (big - small) * open

/** How many bars the line turns into while the song plays. */
export const BARS = 32

/**
 * The shape of a song as bars from 0.3 to 1: always the same for the same
 * song, quieter at the start and the end like a real track.
 */
export function waveform(song: number, count = BARS) {
  return Array.from({ length: count }, (_, k) => {
    const noise = Math.sin((k + 1) * 12.9898 + (song + 1) * 78.233) * 43758.5453
    const fade = Math.sin(((k + 0.5) / count) * Math.PI) ** 0.4
    return 0.3 + 0.7 * (noise - Math.floor(noise)) * fade
  })
}

/** How tall the bars may grow, in pixels: modest in the small player. */
export const waveHeight = (open: number) => mix(13, 22, open)

/** The card, centred on the stage. */
export function cardAt(open: number) {
  const [w, h] = [mix(320, 264, open), mix(84, 412, open)]
  return { w, h, x: (STAGE.w - w) / 2, y: (STAGE.h - h) / 2, r: mix(28, 34, open) }
}

/** The cover, inside the card. */
export const coverAt = (open: number) => ({
  x: mix(12, 16, open),
  y: mix(12, 16, open),
  size: mix(60, 232, open),
  r: mix(17, 20, open),
})

/** Title, line and buttons, inside the card. Buttons go by their middle. */
export function partsAt(open: number) {
  return {
    words: { x: mix(86, 20, open), y: mix(16, 262, open), scale: mix(1, 1.22, open) },
    line: { x: mix(86, 20, open), y: mix(62, 321, open), w: mix(110, 224, open) },
    keys: { x: mix(253, 132, open), y: mix(42, 372, open), apart: mix(37, 62, open), scale: mix(1, 1.36, open) },
  }
}

/**
 * Songs sit on the sides of the cover, one every half turn. Given how far it
 * has turned, which side faces us and at what angle, from -90 to 90.
 */
export function facing(turn: number) {
  const side = Math.round(turn / 180)
  return { side, angle: turn - side * 180 }
}

/** Play (0) into pause (1): the two halves of the triangle stand up as bars. */
export function glyph(p: number) {
  const half = (from: number[], to: number[]) => {
    const n = from.map((v, i) => mix(v, to[i], p).toFixed(2))
    return `M${n[0]} ${n[1]}L${n[2]} ${n[3]}L${n[4]} ${n[5]}L${n[6]} ${n[7]}Z`
  }
  return (
    half([7.5, 5, 13, 8.5, 13, 15.5, 7.5, 19], [7, 5.5, 10, 5.5, 10, 18.5, 7, 18.5]) +
    half([13, 8.5, 18.5, 12, 18.5, 12, 13, 15.5], [14, 5.5, 17, 5.5, 17, 18.5, 14, 18.5])
  )
}

/** Seconds as `m:ss`. */
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** The song `step` places away, round and round. */
export const wrap = (index: number, count: number) => ((index % count) + count) % count
