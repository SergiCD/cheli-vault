import { describe, expect, it } from 'vitest'
import { bender, fibres, FLAT, H, perforation, STUB_W, toHole, tornSide, type Bend } from './paper'

const half: Bend = { torn: H / 2, from: 1, angle: 0.4, held: 1, curl: 0 }

describe('perforation', () => {
  const edge = perforation('BN 2043A')

  it('tears both halves along the same fibres, with a hole between', () => {
    const main = tornSide(edge, 'main')
    const stub = tornSide(edge, 'stub')
    const shared = new Set(edge.bridges.flat())
    expect(main).toHaveLength(stub.length)
    main.forEach((p, i) => {
      expect(stub[i].y).toBeCloseTo(p.y)
      if (shared.has(p)) expect(stub[i]).toEqual(p)
      else expect(stub[i].x - p.x).toBeGreaterThan(1)
    })
  })

  it('runs down the whole ticket', () => {
    const ys = tornSide(edge, 'main').map((p) => p.y)
    expect(ys[0]).toBeCloseTo(0)
    expect(ys.at(-1)).toBeCloseTo(H)
    expect(ys).toEqual([...ys].sort((a, b) => a - b))
  })

  it('is the same for the same ticket', () => {
    expect(perforation('BN 2043A')).toEqual(edge)
  })
})

describe('bender', () => {
  it('leaves flat paper where it was', () => {
    const p = bender(FLAT)(STUB_W, 30)
    expect(p.x).toBeCloseTo(STUB_W)
    expect(p.y).toBeCloseTo(30)
  })

  it('opens the torn end and keeps the attached end still', () => {
    const place = bender(half)
    expect(place(0, 0).x).toBeGreaterThan(15)
    for (const v of [H / 2 + 5, H * 0.75, H]) {
      const p = place(40, v)
      expect(p.x).toBeCloseTo(40)
      expect(p.y).toBeCloseTo(v)
    }
  })

  it('opens from the bottom as a mirror of the top', () => {
    const top = bender(half)(50, 20)
    const bottom = bender({ ...half, from: -1, angle: -half.angle })(50, H - 20)
    expect(bottom.x).toBeCloseTo(top.x)
    expect(bottom.y).toBeCloseTo(H - top.y)
  })
})

describe('fibres', () => {
  it('do not join again once they have let go', () => {
    const edge = perforation('BN 2043A')
    const broken = new Set<number>()
    fibres(edge, bender(half), broken)
    expect(broken.size).toBeGreaterThan(0)
    const mended = fibres(edge, bender(FLAT), broken)
    expect(mended.length).toBeLessThan(fibres(edge, bender(FLAT), new Set()).length)
  })
})

describe('toHole', () => {
  it('gives one bridge at a time', () => {
    expect(toHole(0)).toBe(0)
    expect(toHole(8)).toBe(17)
    expect(toHole(17)).toBe(17)
    expect(toHole(H * 2)).toBe(H)
  })
})
