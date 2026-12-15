import { describe, expect, it } from 'vitest'
import { POINTS, readAt, shape, slack, tighten } from './cord'

describe('stock chart cord', () => {
  it('fits any series between the bottom and the top', () => {
    const { up, base } = shape([10, 30, 20])
    expect(up).toHaveLength(POINTS)
    expect([Math.min(...up), Math.max(...up)]).toEqual([0, 1])
    expect(base).toBe(0)
    expect(shape([5, 5, 5]).up.every((v) => v === 0)).toBe(true)
  })

  it('reads between two values', () => {
    expect([readAt([0, 10], 0.25), readAt([0, 10], 2), readAt([3, 4, 8], 1)]).toEqual([2.5, 10, 8])
  })

  it('ends tight, after going past its place', () => {
    const goal = shape([1, 4, 2, 6]).up
    const cord = slack(goal.map(() => 0))
    let over = false
    let steps = 0
    while (tighten(cord, goal, 1 / 240) && steps++ < 2400) over ||= cord.up.some((v) => v > 1.02)
    expect(over).toBe(true)
    expect(steps).toBeLessThan(600)
    cord.up.forEach((v, i) => expect(v).toBeCloseTo(goal[i], 2))
  })

  it('holds the points the change has not reached', () => {
    const cord = slack(Array(POINTS).fill(0))
    expect(tighten(cord, Array(POINTS).fill(1), 1 / 240, { from: 10, reach: 5 })).toBe(true)
    expect(cord.up[12]).toBeGreaterThan(0)
    expect(cord.up[30]).toBe(0)
  })
})
