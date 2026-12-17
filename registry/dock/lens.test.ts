import { describe, expect, it } from 'vitest'
import { centres, lens, place, pull, restWidth, type Row } from './lens'

const row: Row = { size: 30, gap: 10, pad: 5, divider: 11 }

describe('dock', () => {
  it('lines the icons up, with the divider before the last one', () => {
    expect(centres(3, row)).toEqual([20, 60, 111])
    expect(restWidth(3, row)).toBe(131)
  })

  it('swells the icon under the pointer most and fades to nothing at the reach', () => {
    const rest = [0, 50, 100, 150]
    const [a, b, c, d] = lens(rest, 50, 100, 100)
    expect(b).toBeCloseTo(1.95)
    expect(a).toBeGreaterThan(1)
    expect(a).toBe(c)
    expect(d).toBe(1)
    expect(lens(rest, null, 100, 100)).toEqual([1, 1, 1, 1])
    expect(lens(rest, 50, 0, 100)).toEqual([1, 1, 1, 1])
  })

  it('places grown icons side by side', () => {
    expect(place([30, 30, 30], row)).toEqual(centres(3, row))
    const [first, second] = place([60, 30, 30], row)
    expect(first).toBe(35)
    expect(second).toBe(90)
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, 420, 26) && steps++ < 2400) over ||= spring.at > 1.01
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
