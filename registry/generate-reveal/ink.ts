/*
 * How ink soaks through paper. The sheet is a grid where every cell drinks at
 * its own speed (blotches of thirstier paper, and long fibres that carry ink
 * ahead), and the result is the moment the ink gets to each cell. A frame of
 * the stain is then only a comparison: has the ink got here yet, and how long
 * ago?
 */

/** A seeded random, so one seed always gives the same sheet of paper. */
export function randomFrom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth blotches between 0 and 1, each about `size` cells wide. */
function blotches(w: number, h: number, size: number, random: () => number) {
  const cols = Math.ceil(w / size) + 2
  const knots = Float32Array.from({ length: cols * (Math.ceil(h / size) + 2) }, random)
  const ease = (x: number) => x * x * (3 - 2 * x)
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / size)
    const v = ease(y / size - row)
    for (let x = 0; x < w; x++) {
      const col = Math.floor(x / size)
      const u = ease(x / size - col)
      const at = row * cols + col
      const top = knots[at] + (knots[at + 1] - knots[at]) * u
      const bottom = knots[at + cols] + (knots[at + cols + 1] - knots[at + cols]) * u
      out[y * w + x] = top + (bottom - top) * v
    }
  }
  return out
}

/** How fast each cell drinks. With `rough` at 0 the whole sheet is the same. */
function paper(w: number, h: number, rough: number, random: () => number) {
  const layers = [
    { size: 30, weight: 0.46 },
    { size: 12, weight: 0.32 },
    { size: 4, weight: 0.22 },
  ].map(({ size, weight }) => ({ weight, cells: blotches(w, h, size, random) }))
  const speed = new Float32Array(w * h)
  for (let i = 0; i < speed.length; i++) {
    let n = 0
    for (const { weight, cells } of layers) n += cells[i] * weight
    speed[i] = Math.exp((n - 0.5) * 3.2 * rough)
  }
  // fibres: long, slightly bent hairs where the ink runs ahead
  const fibres = Math.round((w * h) / 130)
  for (let f = 0; f < fibres; f++) {
    let x = random() * w
    let y = random() * h
    let turn = random() * Math.PI * 2
    const bend = (random() - 0.5) * 0.12
    const length = 8 + random() * 22
    const pull = 1 + (0.6 + random() * 1.6) * rough
    for (let s = 0; s < length; s++) {
      const at = Math.floor(y) * w + Math.floor(x)
      if (x >= 0 && y >= 0 && x < w && y < h) speed[at] = Math.max(speed[at], Math.min(4, speed[at] * pull))
      x += Math.cos(turn)
      y += Math.sin(turn)
      turn += bend
    }
  }
  return speed
}

/**
 * When the ink dropped at (`ox`, `oy`) reaches every cell, from 0 (the drop)
 * to 1 (the last corner). It is the fast marching method: always settle the
 * cell the ink reaches next, and work out its neighbours from there.
 */
export function soak(w: number, h: number, ox: number, oy: number, rough: number, seed: number): Float32Array {
  const speed = paper(w, h, rough, randomFrom(seed))
  const when = new Float32Array(w * h).fill(Infinity)
  const settled = new Uint8Array(w * h)
  // a heap of [time, cell]; a cell can be in it twice, the later one is skipped
  const times: number[] = []
  const cells: number[] = []

  const push = (time: number, cell: number) => {
    let i = times.length
    while (i > 0) {
      const up = (i - 1) >> 1
      if (times[up] <= time) break
      times[i] = times[up]
      cells[i] = cells[up]
      i = up
    }
    times[i] = time
    cells[i] = cell
  }
  const pop = () => {
    const first = cells[0]
    const time = times.pop()!
    const cell = cells.pop()!
    const n = times.length
    let i = 0
    while (n) {
      let next = i * 2 + 1
      if (next >= n) break
      if (next + 1 < n && times[next + 1] < times[next]) next++
      if (times[next] >= time) break
      times[i] = times[next]
      cells[i] = cells[next]
      i = next
    }
    if (n) {
      times[i] = time
      cells[i] = cell
    }
    return first
  }

  const startX = Math.min(w - 1, Math.max(0, Math.round(ox)))
  const startY = Math.min(h - 1, Math.max(0, Math.round(oy)))
  when[startY * w + startX] = 0
  push(0, startY * w + startX)

  const reach = (x: number, y: number) => {
    const at = y * w + x
    if (settled[at]) return
    const across = Math.min(x > 0 ? when[at - 1] : Infinity, x < w - 1 ? when[at + 1] : Infinity)
    const down = Math.min(y > 0 ? when[at - w] : Infinity, y < h - 1 ? when[at + w] : Infinity)
    const cost = 1 / speed[at]
    const gap = Math.abs(across - down)
    // both ways bring ink: the front arrives at an angle; otherwise straight
    const time =
      gap < cost ? (across + down + Math.sqrt(2 * cost * cost - gap * gap)) / 2 : Math.min(across, down) + cost
    if (time < when[at]) {
      when[at] = time
      push(time, at)
    }
  }

  let last = 0
  while (times.length) {
    const at = pop()
    if (settled[at]) continue
    settled[at] = 1
    last = when[at]
    const x = at % w
    const y = (at - x) / w
    if (x > 0) reach(x - 1, y)
    if (x < w - 1) reach(x + 1, y)
    if (y > 0) reach(x, y - 1)
    if (y < h - 1) reach(x, y + 1)
  }
  if (last > 0) for (let i = 0; i < when.length; i++) when[i] /= last
  return when
}

/** Stretch a grid to a larger size, smoothly. */
export function enlarge(from: Float32Array, w: number, h: number, toW: number, toH: number): Float32Array {
  const out = new Float32Array(toW * toH)
  for (let y = 0; y < toH; y++) {
    const fy = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / toH - 0.5))
    const row = Math.min(h - 2, Math.floor(fy))
    for (let x = 0; x < toW; x++) {
      const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / toW - 0.5))
      const col = Math.min(w - 2, Math.floor(fx))
      const at = row * w + col
      const u = fx - col
      const top = from[at] + (from[at + 1] - from[at]) * u
      const bottom = from[at + w] + (from[at + w + 1] - from[at + w]) * u
      out[y * toW + x] = top + (bottom - top) * (fy - row)
    }
  }
  return out
}
