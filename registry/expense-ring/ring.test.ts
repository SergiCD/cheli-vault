import { describe, expect, it } from 'vitest'
import { arc, polar, pull, sliceAt, slices, stretch } from './ring'

describe('expense ring', () => {
  it('cuts the ring as big as the values, with gaps', () => {
    const [a, b] = slices([1, 3], 0.1)
    expect([a.share, b.share]).toEqual([0.25, 0.75])
    expect(a.start).toBeCloseTo(0.05)
    expect(b.start - a.end).toBeCloseTo(0.1)
    expect(b.end).toBeCloseTo(Math.PI * 2 - 0.05)
  })

  it('measures angles from twelve o’clock, clockwise', () => {
    const [x, y] = polar(Math.PI / 2, 10)
    expect([x, y].map(Math.round)).toEqual([10, -0])
    expect(arc(0, Math.PI, 10)).toBe('M0.00 -10.00A10 10 0 0 1 0.00 10.00')
  })

  it('finds the piece under a point, and none off the band', () => {
    const pieces = slices([1, 1, 1, 1], 0.1)
    expect(sliceAt(pieces, 50, -1, 40, 60)).toBe(0)
    expect(sliceAt(pieces, 50, 1, 40, 60)).toBe(1)
    expect(sliceAt(pieces, 0, 50, 40, 60)).toBe(2)
    expect(sliceAt(pieces, -1, -50, 40, 60)).toBe(3)
    expect(sliceAt(pieces, 5, 5, 40, 60)).toBeNull()
  })

  it('comes out freely, then stretches, and hardly goes in', () => {
    expect(stretch(10, 12)).toBe(10)
    expect(stretch(32, 12)).toBe(18)
    expect(stretch(-20, 12)).toBe(-3)
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 12, 1 / 240, 320, 18) && steps++ < 2400) over ||= spring.at > 12.2
    expect(over).toBe(true)
    expect(spring.at).toBe(12)
  })
})
