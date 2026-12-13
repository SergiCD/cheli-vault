/** A sheet of paper as a net of points, each with how it creases. */
export interface Sheet {
  w: number
  h: number
  /** Flat places, from the middle of the sheet: x, y, x, y… */
  flat: Float32Array
  /** How each point creases: -1 a valley, 1 a ridge. */
  crease: Float32Array
  /** Triangles, as three points each. */
  faces: Uint16Array
}

/** How far round itself the sheet wraps when it is a ball: not quite to the other side. */
const WRAP = 2.9
/** How much smaller the ball gets than a smooth sphere of the same paper. */
const PRESS = 0.43

/** Same numbers every time, so the paper always creases the same way. */
function dice(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** A sheet `w` by `h`, as `cols` by `rows` uneven pieces. */
export function sheetOf(w: number, h: number, cols: number, rows: number, seed = 7): Sheet {
  const roll = dice(seed)
  const across = cols + 1
  const flat = new Float32Array(across * (rows + 1) * 2)
  const crease = new Float32Array(across * (rows + 1))
  // long folds crossing the sheet, each with its direction and its own pace
  const folds = Array.from({ length: 5 }, () => ({ turn: roll() * Math.PI, wave: 46 + roll() * 60, shift: roll() }))
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const i = r * across + c
      const rim = r === 0 || c === 0 || r === rows || c === cols
      const loose = rim ? 0 : 0.62
      const x = ((c + (roll() - 0.5) * loose) / cols - 0.5) * w
      const y = ((r + (roll() - 0.5) * loose) / rows - 0.5) * h
      flat[i * 2] = x
      flat[i * 2 + 1] = y
      let sum = 0
      for (const { turn, wave, shift } of folds) {
        const along = (x * Math.cos(turn) + y * Math.sin(turn)) / wave + shift
        sum += Math.abs((along - Math.floor(along)) * 2 - 1) * 2 - 1
      }
      crease[i] = Math.max(-1, Math.min(1, sum * 0.34 + (roll() - 0.5) * 1.1))
    }
  const faces: number[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = r * across + c
      const [b, d, e] = [a + 1, a + across, a + across + 1]
      if (roll() > 0.5) faces.push(a, b, d, b, e, d)
      else faces.push(a, b, e, a, e, d)
    }
  return { w, h, flat, crease, faces: new Uint16Array(faces) }
}

/** How big the ball is, from its middle, without its creases. */
export const ballOf = ({ w, h }: Sheet) => (Math.hypot(w, h) / 2 / WRAP) * (1 - PRESS)

/**
 * Where every point of the sheet is, as x, y, z. `crush` goes from a flat
 * sheet to a ball; `worn` leaves creases on it even when it is flat.
 */
export function crumple(sheet: Sheet, crush: number, worn: number, out: Float32Array): Float32Array {
  const { flat, crease } = sheet
  const far = Math.hypot(sheet.w, sheet.h) / 2
  const bend = Math.max(1e-6, (crush * WRAP) / far)
  const size = 1 - PRESS * crush
  // creased the most halfway, when there is paper everywhere; squeezed tight at the end
  const deep = crush * (1 - crush) * 46 + crush * 9 + worn * (1 - crush) * 2.6
  const back = crush * crush * (far / WRAP)
  for (let i = 0; i < crease.length; i++) {
    const [x, y] = [flat[i * 2], flat[i * 2 + 1]]
    const away = Math.hypot(x, y) || 1e-5
    const turn = away * bend
    const lift = crease[i] * deep
    // wrapped round a ball, and pushed in or out of it by its crease
    const side = Math.sin(turn) / bend + Math.sin(turn) * lift
    out[i * 3] = (x / away) * side * size
    out[i * 3 + 1] = (y / away) * side * size
    out[i * 3 + 2] = ((Math.cos(turn) - 1) / bend + back + Math.cos(turn) * lift) * size
  }
  return out
}
