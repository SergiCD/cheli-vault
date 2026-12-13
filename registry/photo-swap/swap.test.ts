import { describe, expect, it } from 'vitest'
import { between, frame, slot, STAGE, stepAside, wayUp } from './swap'

describe('photo swap', () => {
  it.each([2, 5, 6])('keeps %s slots inside the stage, without touching', (count) => {
    const slots = Array.from({ length: count }, (_, i) => slot(i, count))
    expect(slots[0].x - slots[0].w / 2).toBeGreaterThanOrEqual(0)
    expect(slots[count - 1].x + slots[0].w / 2).toBeLessThanOrEqual(STAGE.w + 0.01)
    expect(slots[1].x - slots[0].x).toBeGreaterThan(slots[0].w)
  })

  it('goes from one place to the other', () => {
    expect(between(slot(0, 5), frame(), 0)).toEqual(slot(0, 5))
    expect(between(slot(0, 5), frame(), 1)).toEqual(frame())
  })

  it('measures how far up a photo has been taken', () => {
    const from = slot(1, 5)
    expect(wayUp(from, from.x, from.y)).toBe(0)
    expect(wayUp(from, frame().x, frame().y)).toBe(1)
    expect(wayUp(from, from.x, from.y + 50)).toBe(0)
  })

  it('steps aside away from the photo coming up', () => {
    const [left, right] = [slot(0, 5), slot(4, 5)]
    expect(stepAside(right, 0.5, left).x).toBeGreaterThan(between(frame(), right, 0.5).x)
    expect(stepAside(right, 1, left).x).toBeCloseTo(right.x)
  })
})
