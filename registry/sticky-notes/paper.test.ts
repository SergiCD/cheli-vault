import { describe, expect, it } from 'vitest'
import { pull, slide, tilt, turn, unturn } from './paper'

describe('sticky notes', () => {
  it('hangs from a held corner and stays straight held at the middle', () => {
    expect(tilt({ x: 0, y: 0 }, 0, 100)).toBe(0)
    expect(tilt({ x: -1, y: -1 }, 0, 100)).toBeGreaterThan(0)
    expect(tilt({ x: 1, y: -1 }, 0, 100)).toBeLessThan(0)
    expect(tilt({ x: -1, y: -1 }, 0, 0)).toBe(0)
  })

  it('trails behind when it moves, the other way when held at the bottom', () => {
    expect(tilt({ x: 0, y: -1 }, 400, 100)).toBeGreaterThan(0)
    expect(tilt({ x: 0, y: 1 }, 400, 100)).toBeLessThan(0)
    expect(Math.abs(tilt({ x: 0, y: -1 }, 99999, 100))).toBe(20)
  })

  it('slides, slows down and bounces softly off an edge', () => {
    let step = { at: 50, speed: 600 }
    let bounced = false
    for (let i = 0; i < 2000 && step.speed !== 0; i++) {
      step = slide(step.at, step.speed, 0, 100, 1 / 240)
      bounced ||= step.speed < 0
      expect(step.at).toBeLessThanOrEqual(100)
    }
    expect(bounced).toBe(true)
    expect(step.speed).toBe(0)
  })

  it('turns points into and out of a tilted note', () => {
    const inside = unturn(10, 0, 90)
    expect(inside.x).toBeCloseTo(0)
    expect(inside.y).toBeCloseTo(-10)
    const back = turn(inside.x, inside.y, 90)
    expect(back.x).toBeCloseTo(10)
    expect(back.y).toBeCloseTo(0)
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, 170, 9) && steps++ < 4800) over ||= spring.at > 1.01
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
