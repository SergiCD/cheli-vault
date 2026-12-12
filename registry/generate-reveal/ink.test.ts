import { describe, expect, it } from 'vitest'
import { enlarge, soak } from './ink'

const W = 40
const H = 60

describe('soak', () => {
  it('starts at the drop and reaches the whole sheet, the last cell at 1', () => {
    const when = soak(W, H, 10, 20, 1, 3)
    expect(when[20 * W + 10]).toBe(0)
    expect(when.every((t) => t >= 0 && t <= 1)).toBe(true)
    expect(Math.max(...when)).toBeCloseTo(1, 5)
  })

  it('only gets to a cell through a wetter one, so no stain appears on its own', () => {
    const when = soak(W, H, 20, 30, 1, 7)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (x === 20 && y === 30) continue
        const around = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H)
        expect(Math.min(...around.map(([a, b]) => when[b * W + a]))).toBeLessThan(when[y * W + x])
      }
  })

  it('spreads as a circle on perfectly even paper', () => {
    const when = soak(W, H, 20, 30, 0, 1)
    const straight = when[30 * W + 30]
    const slanted = when[37 * W + 27] // 7 across and 7 down: nearly 10 away
    expect(Math.abs(slanted / straight - Math.hypot(7, 7) / 10)).toBeLessThan(0.12)
  })

  it('gives the same stain for the same seed, and another for another', () => {
    const a = soak(W, H, 20, 30, 1, 5)
    expect(soak(W, H, 20, 30, 1, 5)).toEqual(a)
    expect(soak(W, H, 20, 30, 1, 6)).not.toEqual(a)
  })
})

describe('enlarge', () => {
  it('keeps the values in range and the corners in place', () => {
    const when = soak(W, H, 0, 0, 1, 2)
    const big = enlarge(when, W, H, W * 3, H * 3)
    expect(big).toHaveLength(W * H * 9)
    expect(big[0]).toBeCloseTo(0, 5)
    expect(big[big.length - 1]).toBeCloseTo(when[when.length - 1], 5)
  })
})
