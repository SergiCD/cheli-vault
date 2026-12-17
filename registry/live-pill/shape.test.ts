import { describe, expect, it } from 'vitest'
import { clock, pull, shape, springiness } from './shape'

describe('live pill', () => {
  it('grows from a nub to a pill to a card', () => {
    const idle = shape('idle', false)
    const small = shape('timer', false)
    const big = shape('timer', true)
    expect(small.w).toBeGreaterThan(idle.w)
    expect(big.h).toBeGreaterThan(small.h)
    expect(small.r).toBe(small.h / 2)
    expect(shape('done', true)).toEqual(shape('done', false))
  })

  it('writes minutes and seconds', () => {
    expect(clock(272)).toBe('04:32')
    expect(clock(5.9)).toBe('00:05')
    expect(clock(-3)).toBe('00:00')
  })

  it('springs more as the bounce goes up', () => {
    expect(springiness(100).drag).toBeLessThan(springiness(0).drag)
  })

  it('springs past its goal and lands on it', () => {
    const { stiff, drag } = springiness(60)
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, stiff, drag) && steps++ < 2400) over ||= spring.at > 1.01
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
