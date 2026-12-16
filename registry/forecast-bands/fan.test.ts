import { describe, expect, it } from 'vitest'
import { band, forecast, line, pull, readAt, Z } from './fan'

describe('forecast bands', () => {
  it('starts from today with no doubt, and doubts more further ahead', () => {
    const { middle, half, most } = forecast(100, [100, 100, 100, 100], 0.1)
    expect(middle).toEqual([100, 100, 100, 100, 100])
    expect(most[0]).toBe(0)
    expect(most[1]).toBeCloseTo(10 * Z.most)
    expect(most[4]).toBeCloseTo(20 * Z.most)
    half.forEach((h, k) => expect(h).toBeLessThanOrEqual(most[k]))
  })

  it('reads between two values', () => {
    expect([readAt([0, 10], 0.25), readAt([0, 10], 2), readAt([3, 4, 8], 1)]).toEqual([2.5, 10, 8])
  })

  it('draws a line and closes a band', () => {
    expect(
      line([
        [0, 0],
        [10, 10],
      ]),
    ).toBe('M0.00 0.00L10.00 10.00')
    const shape = band(
      [
        [0, 0],
        [10, 0],
      ],
      [
        [0, 5],
        [10, 5],
      ],
    )
    expect(shape).toBe('M0.00 0.00L10.00 0.00L10.00 5.00L0.00 5.00Z')
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, 210, 13) && steps++ < 2400) over ||= spring.at > 1.02
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
