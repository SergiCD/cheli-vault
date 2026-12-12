/*
 * The paper of the boarding pass, with no React in it: where the holes are,
 * how the edge between them tears, and how the stub bends while it peels.
 *
 * Everything is measured from the seam: `u` runs into the stub, `v` runs down
 * the ticket. Bending is a spine, the line of the seam itself: each row has an
 * angle, and adding the rows up gives the curve the rest of the stub hangs on.
 */

export const H = 244
export const STUB_W = 112
export const R = 22
const PITCH = 10
const HOLE = 2.3
const FIRST = 7
/* how many pixels of paper the bend is spread over */
const SOFT = 96
const ROWS = 60

export interface Point {
  x: number
  y: number
}

/** One bridge of paper between two holes: the line it tears along. */
export type Bridge = Point[]

export interface Edge {
  holes: number[]
  bridges: Bridge[]
}

/** The perforation of a ticket: same seed, same fibres. */
export function perforation(seed: string): Edge {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const rand = () => {
    h = (h * 1664525 + 1013904223) >>> 0
    return h / 2 ** 32
  }
  const holes: number[] = []
  for (let v = FIRST; v <= H - FIRST + 0.5; v += PITCH) holes.push(v)
  const ends = [-HOLE, ...holes, H + HOLE]
  const bridges = ends.slice(1).map((next, i) => {
    const a = ends[i] + HOLE
    const b = next - HOLE
    // one soft bulge with a ripple on it, flat where it meets the holes
    const bulge = (rand() - 0.5) * 2.2
    const ripple = (rand() - 0.5) * 1.2
    return Array.from({ length: 7 }, (_, n) => {
      const t = n / 6
      return { x: bulge * Math.sin(Math.PI * t) + ripple * Math.sin(2 * Math.PI * t), y: a + (b - a) * t }
    })
  })
  return { holes, bridges }
}

/** The torn side of one half, top to bottom: bridges joined by half holes. */
export function tornSide(edge: Edge, side: 'main' | 'stub'): Point[] {
  const out: Point[] = []
  const way = side === 'stub' ? 1 : -1
  edge.bridges.forEach((bridge, i) => {
    out.push(...bridge)
    const hole = edge.holes[i]
    if (hole === undefined) return
    for (let n = 1; n < 6; n++) {
      const a = (n / 6) * Math.PI
      out.push({ x: way * HOLE * Math.sin(a), y: hole - HOLE * Math.cos(a) })
    }
  })
  return out
}

const corner = (cx: number, cy: number, from: number) =>
  Array.from({ length: 9 }, (_, n) => {
    const a = from + (n / 8) * (Math.PI / 2)
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }
  })

/** The stub's outline while flat, with enough points along it to bend well. */
export function stubOutline(edge: Edge): Point[] {
  const right = Array.from({ length: 24 }, (_, n) => ({ x: STUB_W, y: R + ((n + 1) / 25) * (H - 2 * R) }))
  return [
    ...corner(STUB_W - R, R, -Math.PI / 2),
    ...right,
    ...corner(STUB_W - R, H - R, 0),
    ...tornSide(edge, 'stub').reverse(),
  ]
}

export interface Bend {
  /** How much of the seam has given, in pixels from the end it opens at. */
  torn: number
  /** 1 opens from the top, -1 from the bottom. */
  from: 1 | -1
  /** Angle of the loose end, in radians, clockwise. */
  angle: number
  /** 1 while the far end is still held flat by the ticket, 0 once it is free. */
  held: number
  /** Extra curve over the whole stub, in radians from end to end. */
  curl: number
}

export const FLAT: Bend = { torn: 0, from: 1, angle: 0, held: 1, curl: 0 }

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

export interface Placed extends Point {
  angle: number
}

/** Bends the stub: returns where any point of the flat paper ends up. */
export function bender(bend: Bend): (u: number, v: number) => Placed {
  const step = H / ROWS
  const angleAt = (v: number) => {
    const along = bend.from === 1 ? v : H - v
    const loose = 1 - bend.held * (1 - smooth((bend.torn - along) / SOFT))
    return bend.angle * loose + bend.curl * (0.5 - v / H)
  }
  const angles = Array.from({ length: ROWS + 1 }, (_, i) => angleAt(i * step))
  const spine: Point[] = new Array(ROWS + 1)
  // build the curve from the end that is still attached
  const walk = (i: number, next: number, way: 1 | -1) => {
    const a = (angles[i] + angles[next]) / 2
    spine[next] = { x: spine[i].x - Math.sin(a) * step * way, y: spine[i].y + Math.cos(a) * step * way }
  }
  if (bend.from === 1) {
    spine[ROWS] = { x: 0, y: H }
    for (let i = ROWS; i > 0; i--) walk(i, i - 1, -1)
  } else {
    spine[0] = { x: 0, y: 0 }
    for (let i = 0; i < ROWS; i++) walk(i, i + 1, 1)
  }
  return (u, v) => {
    const at = Math.min(ROWS, Math.max(0, v / step))
    const i = Math.min(ROWS - 1, Math.floor(at))
    const t = at - i
    const angle = angles[i] + (angles[i + 1] - angles[i]) * t
    return {
      x: spine[i].x + (spine[i + 1].x - spine[i].x) * t + u * Math.cos(angle),
      y: spine[i].y + (spine[i + 1].y - spine[i].y) * t + u * Math.sin(angle),
      angle,
    }
  }
}

const n2 = (n: number) => n.toFixed(2)

export const toPath = (points: Point[]) => `M${points.map((p) => `${n2(p.x)} ${n2(p.y)}`).join('L')}Z`

/** The main part: rounded on the left, perforated on the right. */
export function mainPath(width: number, edge: Edge): string {
  const side = tornSide(edge, 'main')
    .map((p) => `L${n2(width + p.x)} ${n2(p.y)}`)
    .join('')
  return `M${R} 0${side}L${R} ${H}A${R} ${R} 0 0 1 0 ${H - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z`
}

/* past this gap a fibre lets go, in pixels */
const SNAP = 8

/**
 * The paper between the halves. Where a bridge is whole, a thin cover hides
 * the join; as it opens, the cover stretches into two fibres that thin out in
 * the middle and then let go. `broken` remembers which have, so they do not
 * join again when the paper comes back.
 */
export function fibres(edge: Edge, place: (u: number, v: number) => Point, broken: Set<number>): string {
  let d = ''
  for (const [i, bridge] of edge.bridges.entries()) {
    if (broken.has(i)) continue
    const mid = bridge[3]
    const moved = place(mid.x, mid.y)
    const gap = Math.hypot(moved.x - mid.x, moved.y - mid.y)
    if (gap >= SNAP) {
      broken.add(i)
      continue
    }
    if (gap < 0.7) {
      const left = bridge.map((p) => `${n2(p.x - 0.7)} ${n2(p.y)}`)
      const right = [...bridge].reverse().map((p) => {
        const q = place(p.x, p.y)
        return `${n2(q.x + 0.7)} ${n2(q.y)}`
      })
      d += `M${[...left, ...right].join('L')}Z`
      continue
    }
    const waist = 1.3 * (1 - gap / SNAP) ** 1.4
    for (const at of [1, 4]) {
      const a = bridge[at]
      const b = place(a.x, a.y)
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2 + gap * 0.12
      d += `M${n2(a.x - 0.4)} ${n2(a.y - 1)}Q${n2(mx)} ${n2(my - waist)} ${n2(b.x + 0.4)} ${n2(b.y - 1)}`
      d += `L${n2(b.x + 0.4)} ${n2(b.y + 1)}Q${n2(mx)} ${n2(my + waist)} ${n2(a.x - 0.4)} ${n2(a.y + 1)}Z`
    }
  }
  return d
}

/** The next hole at or after a length of tear: paper gives a bridge at a time. */
export const toHole = (torn: number) => (torn <= 0 ? 0 : Math.min(H, FIRST + Math.ceil((torn - FIRST) / PITCH) * PITCH))
