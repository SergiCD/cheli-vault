import { describe, expect, it } from 'vitest'
import { landOn, placeOf, poseOf } from './loop'

describe('card loop', () => {
  it('puts every card one behind the other, starting anywhere', () => {
    const places = [0, 1, 2, 3, 4].map((i) => placeOf(i, 7, 5))
    expect([...places].sort()).toEqual([0, 1, 2, 3, 4])
    expect(places[2]).toBe(0)
  })

  it('never jumps: each end of the way round meets the line', () => {
    const near = (a: number, b: number) => {
      const [p, q] = [poseOf(a, 5), poseOf(b, 5)]
      for (const key of ['x', 'y', 'turn', 'scale', 'light'] as const) expect(p[key]).toBeCloseTo(q[key], 1)
    }
    near(-0.00001, 0)
    near(-0.99999, 4)
  })

  it('changes from over to under only when it is clear of the others', () => {
    const half = poseOf(-0.5, 5)
    expect(half.turn).toBeLessThan(-70)
    expect(half.x).toBeLessThan(-115)
    expect(poseOf(-0.49, 5).above).toBe(true)
    expect(poseOf(-0.51, 5).above).toBe(false)
  })

  it('lands on a card, however hard the throw', () => {
    expect(landOn(2.3, 0)).toBe(2)
    expect(landOn(2, 900)).toBe(5)
    expect(landOn(2, -900)).toBe(-1)
  })
})
