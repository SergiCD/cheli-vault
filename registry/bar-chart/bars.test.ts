import { describe, expect, it } from 'vitest'
import { barAt, heights, lay, pull, weights } from './bars'

describe('bar chart', () => {
  it('swells the touched bar and a little its neighbours', () => {
    expect(weights(4, null, 60)).toEqual([1, 1, 1, 1])
    const [a, b, c, d] = weights(4, 1, 60)
    expect(b).toBeGreaterThan(a)
    expect(a).toBeGreaterThan(d)
    expect(a).toBe(c)
    expect(weights(3, 0, 0)).toEqual([1, 1, 1])
  })

  it('shares the width, gaps included', () => {
    const bars = lay([1, 3, 1], 100, 5)
    expect(bars.map((bar) => bar.w)).toEqual([18, 54, 18])
    expect(bars[2].x + bars[2].w).toBe(100)
  })

  it('finds the bar under a point, gap included', () => {
    const bars = lay([1, 1, 1, 1], 100, 4)
    expect([barAt(bars, -5), barAt(bars, 10), barAt(bars, 23), barAt(bars, 26), barAt(bars, 120)]).toEqual([
      0, 0, 0, 1, 3,
    ])
  })

  it('measures every bar against the biggest', () => {
    expect(heights([5, 10, 0])).toEqual([0.5, 1, 0])
    expect(heights([0, 0])).toEqual([0, 0])
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, 260, 17) && steps++ < 2400) over ||= spring.at > 1.02
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
