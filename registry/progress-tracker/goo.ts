/** A drop of ink: a middle and a radius. */
export interface Drop {
  x: number
  r: number
}

/**
 * The outline of a drop being pulled in two along a line: two whole circles
 * joined by a neck that thins as they part. All of it turns the same way, so
 * it fills as one shape. The order of the drops does not matter.
 */
export function goo(one: Drop, two: Drop, y: number, reach = 130): string {
  const [a, b] = one.x <= two.x ? [one, two] : [two, one]
  const d = b.x - a.x
  const mid = a.x + d / 2
  const neck = neckOf(a, b, reach)
  const h = d / 4
  const f = (v: number) => v.toFixed(2)
  const p = (x: number, dy: number) => `${f(x)} ${f(y + dy)}`
  const round = ({ x, r }: Drop) => `M${p(x, -r)}A${f(r)} ${f(r)} 0 0 1 ${p(x, r)}A${f(r)} ${f(r)} 0 0 1 ${p(x, -r)}Z`
  return [
    round(a),
    round(b),
    `M${p(a.x, -a.r)}`,
    `C${p(a.x + h, -a.r)} ${p(mid - h, -neck)} ${p(mid, -neck)}`,
    `C${p(mid + h, -neck)} ${p(b.x - h, -b.r)} ${p(b.x, -b.r)}`,
    `L${p(b.x, b.r)}`,
    `C${p(b.x - h, b.r)} ${p(mid + h, neck)} ${p(mid, neck)}`,
    `C${p(mid - h, neck)} ${p(a.x + h, a.r)} ${p(a.x, a.r)}Z`,
  ].join('')
}

/** Half the thickness of the neck: as fat as the drops together, a thread at `reach`. */
export function neckOf(a: Drop, b: Drop, reach = 130): number {
  const apart = Math.min(1, Math.abs(b.x - a.x) / reach)
  return ((a.r + b.r) / 2) * (1 - apart) ** 1.6 + Math.min(a.r, b.r) * 0.28 * apart
}

/** How much of its size a drop keeps `away` from a step: all of it on top, none halfway to the next. */
export function swell(away: number, gap: number): number {
  const t = Math.min(1, Math.max(0, (Math.abs(away) / gap - 0.2) / 0.3))
  return 1 - t * t * (3 - 2 * t)
}
