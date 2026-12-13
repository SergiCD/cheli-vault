import { describe, expect, it } from 'vitest'
import { bandPath, leftOf, restAfter } from './band'

describe('elastic band', () => {
  it('is a straight line when the hand and the ends agree', () => {
    const xs = [...bandPath({ ends: 120, hand: 120, grip: 100, height: 300 }).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)]
    expect(xs.length).toBe(7)
    expect(xs.every(([, x]) => x === '120')).toBe(true)
  })

  it('passes through the hand and keeps its ends on the edges', () => {
    const path = bandPath({ ends: 100, hand: 140, grip: 90, height: 300 })
    expect(path.startsWith('M100 0')).toBe(true)
    expect(path).toContain('140 90')
    expect(path.endsWith('100 300')).toBe(true)
  })

  it('closes round the left side', () => {
    expect(leftOf({ ends: 100, hand: 100, grip: 90, height: 300 })).toMatch(/L-40 300L-40 0Z$/)
  })

  it('goes to the edge only when it is thrown', () => {
    expect(restAfter(100, 0.1, 280)).toBe(100)
    expect(restAfter(100, 1.2, 280)).toBe(280)
    expect(restAfter(100, -1.2, 280)).toBe(0)
    expect(restAfter(330, 0, 280)).toBe(280)
  })
})
