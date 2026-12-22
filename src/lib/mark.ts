/**
 * The logo and the face it wakes into, as one outline. Both are drawn with the
 * same number of curves, starting at the right tip, so each point of one has
 * its place in the other: the two tips of the logo rise and become the ears.
 * The box is 200 wide, with the origin in the middle.
 */

/** A start point, then three points per curve, as x and y in a row. */
export const LOGO: readonly number[] = [
  92.1, -91.7, 85.7, -79.3, 79.1, -67.4, 72.1, -56.4, 64.2, -43.9, 55.8, -32.6, 46.5, -22.8, 42.8, -18.9, 39, -15.3,
  35.1, -11.9, 53.4, -8.1, 67.4, 5.4, 70.1, 24.5, 71.5, 34.2, 69.8, 43.3, 65.9, 50.9, 59.4, 63.4, 46.6, 72.2, 30.7,
  74.5, 8.9, 77.5, -6.6, 67.6, -21.1, 65.6, -21.1, 65.6, -21.1, 65.6, -21.1, 65.6, -33.7, 64, -47.1, 66.2, -60.6, 72,
  -71.2, 76.5, -81.8, 83.2, -92.1, 91.7, -75.6, 59.6, -57.7, 31.2, -35.1, 11.9, -39.2, 11.1, -43.1, 9.7, -46.7, 7.9,
  -59.1, 1.7, -68, -9.7, -70.1, -24.5, -73.6, -49.7, -57.1, -70, -32.3, -74.2, -31.7, -74.3, -31.2, -74.4, -30.7, -74.5,
  -8.9, -77.5, 6.7, -67.6, 21.1, -65.6, 43.7, -62.7, 68.6, -72.3, 92.1, -91.7,
]

export const FACE: readonly number[] = [
  80, -92, 73, -76, 71, -58, 74, -42, 78, -24, 84, -8, 84, 10, 84, 17, 83.1, 23.6, 81.4, 29.7, 75, 51.8, 57.8, 67.5,
  34.7, 75, 24.5, 78.3, 13.1, 80, 1, 80, -19.6, 80, -37.7, 75.1, -51.8, 66, -70.6, 53.9, -82, 34.6, -82, 10, -82, 10,
  -82, 10, -82, 10, -82, -8, -77, -24, -73, -40, -69, -56, -70, -72, -76, -86, -58.2, -82.4, -45.2, -74.2, -32.7, -64,
  -31.1, -62.7, -29.6, -61.3, -28, -60, -22.8, -55.9, -16.2, -53.2, -9.2, -51.9, 2.5, -49.8, 15.2, -51.7, 24, -58, 24.2,
  -58.2, 24.4, -58.3, 24.7, -58.5, 31.5, -63.6, 38.3, -69.1, 45.7, -74.3, 55.6, -81.1, 66.5, -87.5, 80, -92,
]

/** The eyes of the face: centre, then half its width and height. */
export const EYES = [
  { x: -13, y: 16, rx: 14, ry: 25 },
  { x: 33, y: 16, rx: 12.5, ry: 23.5 },
] as const

/** How far the shape turns on the way, so the lower tip swings up into an ear. */
const TURN = (55 * Math.PI) / 180

/** When the eyes start to open, and when they are wide open. */
const EYES_FROM = 0.5
const EYES_TO = 0.95

export type Look = {
  /** Where it looks, from -1 to 1 on each side. */
  x: number
  y: number
  /** 1 with the eyes open, 0 with them shut. */
  lids: number
  /** How far the tips of the ears trail behind, in units of the box. */
  trail: number
}

export const STRAIGHT: Look = { x: 0, y: 0, lids: 1, trail: 0 }

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const short = (value: number) => Math.round(value * 100) / 100

/** The outline between the logo (0) and the face (1), with the eyes cut out of it. Fill it with the even-odd rule. */
export function outline(awake: number, look: Look = STRAIGHT): string {
  const there = clamp(awake)
  const out = turned(TURN * awake)
  const back = turned(-TURN)
  let path = ''

  for (let i = 0; i < LOGO.length; i += 2) {
    const face = back(FACE[i], FACE[i + 1])
    const [x, y] = out(LOGO[i] + (face[0] - LOGO[i]) * awake, LOGO[i + 1] + (face[1] - LOGO[i + 1]) * awake)
    // The higher up the ear, the more it lags.
    const ear = Math.max(0, (-y - 40) / 50) * there
    path += `${i === 0 ? 'M' : i % 6 === 2 ? 'C' : ' '}${short(x - look.trail * ear)} ${short(y)}`
  }
  path += 'Z'

  const open = clamp((awake - EYES_FROM) / (EYES_TO - EYES_FROM))
  if (open === 0) return path
  for (const eye of EYES) {
    const ry = short(Math.max(1.5, eye.ry * open * look.lids))
    const x = short(eye.x + look.x * 15 * there - eye.rx)
    const y = short(eye.y + look.y * 12 * there)
    path += `M${x} ${y}a${eye.rx} ${ry} 0 1 0 ${eye.rx * 2} 0a${eye.rx} ${ry} 0 1 0 ${-eye.rx * 2} 0Z`
  }
  return path
}

function turned(angle: number) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return (x: number, y: number) => [x * cos - y * sin, x * sin + y * cos] as const
}
