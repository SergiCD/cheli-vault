import { describe, expect, it } from 'vitest'
import { lengthOf, rimOf, ripple, wayTo } from './rim'

describe('rimOf', () => {
  const rim = rimOf(270, 220, 36, 240)

  it('goes round the card with its points evenly apart', () => {
    const step = lengthOf(270, 220, 36) / 240
    rim.forEach((p, i) => {
      const next = rim[(i + 1) % rim.length]
      expect(Math.hypot(next.x - p.x, next.y - p.y)).toBeCloseTo(step, 1)
    })
  })

  it('stays on the edge, facing out', () => {
    for (const { x, y, nx, ny } of rim) {
      expect(x).toBeGreaterThanOrEqual(-0.001)
      expect(x).toBeLessThanOrEqual(270.001)
      expect(y).toBeGreaterThanOrEqual(-0.001)
      expect(y).toBeLessThanOrEqual(220.001)
      expect((x - 135) * nx + (y - 110) * ny).toBeGreaterThan(0)
    }
  })
})

describe('wayTo', () => {
  it('takes the short way round', () => {
    expect(wayTo(10, 30, 100)).toBe(20)
    expect(wayTo(90, 10, 100)).toBe(20)
    expect(wayTo(10, 90, 100)).toBe(-20)
  })
})

describe('ripple', () => {
  it('carries a push along the edge, then comes to rest', () => {
    const at = new Float32Array(60)
    const speed = new Float32Array(60)
    const push = new Float32Array(60)
    speed[30] = 400
    for (let i = 0; i < 20; i++) ripple(at, speed, push, 9, 0.002)
    expect(Math.abs(at[36])).toBeGreaterThan(0)
    let steps = 0
    while (ripple(at, speed, push, 9, 0.002) && steps < 5000) steps++
    expect(steps).toBeLessThan(5000)
    expect(Math.max(...at.map(Math.abs))).toBeLessThan(0.5)
  })
})
