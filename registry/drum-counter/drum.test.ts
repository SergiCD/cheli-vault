import { describe, expect, it } from 'vitest'
import { drumsFor, holdPace, shorten, standAt } from './drum'

describe('drum counter', () => {
  it('shows each digit of the number', () => {
    const digits = [0, 1, 2, 3].map((place) => standAt(1284, place) % 10)
    expect(digits).toEqual([4, 8, 2, 1])
  })

  it('carries: only the drums that change move', () => {
    expect(standAt(100, 0) - standAt(99, 0)).toBe(1)
    expect(standAt(100, 1) - standAt(99, 1)).toBe(1)
    expect(standAt(96, 1) - standAt(95, 1)).toBe(0)
  })

  it('uses as many drums as digits', () => {
    expect([0, 9, 10, 1284].map(drumsFor)).toEqual([1, 1, 2, 4])
  })

  it('shortens a long way without changing the digit', () => {
    for (const [from, to] of [
      [3, 4567],
      [4567, 3],
      [5, 12],
    ]) {
      const at = shorten(from, to)
      expect((((at - from) % 10) + 10) % 10).toBe(0)
      expect(Math.abs(to - at)).toBeLessThan(24)
    }
  })

  it('speeds up while a button is held', () => {
    expect(holdPace(1)).toBeGreaterThan(holdPace(8))
    expect(holdPace(200)).toBe(38)
  })
})
