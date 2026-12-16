import { describe, expect, it } from 'vitest'
import { PEEK, pull, rubber, slot, thrown } from './stack'

describe('toast stack', () => {
  it('peeks the ones behind above the front one, smaller and fainter', () => {
    expect(slot(0, false, 60, 8)).toEqual({ y: 0, scale: 1, opacity: 1 })
    const second = slot(1, false, 60, 8)
    expect(second.y).toBeLessThan(0)
    expect(second.scale).toBeLessThan(1)
    expect(second.opacity).toBeLessThan(1)
    expect(slot(PEEK, false, 60, 8).opacity).toBe(0)
  })

  it('lines them up when open', () => {
    expect(slot(2, true, 60, 8)).toEqual({ y: -136, scale: 1, opacity: 1 })
  })

  it('throws a toast away when swiped far or fast the same way', () => {
    expect(thrown(120, 0)).toBe(true)
    expect(thrown(30, 800)).toBe(true)
    expect(thrown(30, -800)).toBe(false)
    expect(thrown(30, 100)).toBe(false)
  })

  it('gives less past the limit', () => {
    expect(rubber(40, 60)).toBe(40)
    expect(rubber(-160, 60)).toBe(-95)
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
