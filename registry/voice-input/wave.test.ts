import { describe, expect, it } from 'vitest'
import { CANCEL, cancelling, clock, fakeLevel, level, rubber, squeeze } from './wave'

describe('voice input', () => {
  it('makes up a voice that stays in range and changes', () => {
    const levels = Array.from({ length: 200 }, (_, i) => fakeLevel(i * 0.07))
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(0.04)
    expect(Math.max(...levels)).toBeLessThanOrEqual(1)
    expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(0.5)
    expect(fakeLevel(1.23)).toBe(fakeLevel(1.23))
  })

  it('reads silence as quiet and a loud wave as loud', () => {
    expect(level(new Uint8Array(64).fill(128))).toBe(0.04)
    const loud = Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 228 : 28))
    expect(level(loud)).toBe(1)
    expect(level([])).toBe(0)
  })

  it('shows the clock as minutes and seconds', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(7.9)).toBe('0:07')
    expect(clock(72)).toBe('1:12')
  })

  it('squeezes a recording into bars that keep its peaks', () => {
    expect(squeeze([0.1, 0.9, 0.2, 0.3], 2)).toEqual([0.9, 0.3])
    expect(squeeze([0.5], 3)).toEqual([0.5, 0.5, 0.5])
    expect(squeeze([], 2)).toEqual([0.04, 0.04])
  })

  it('measures a cancelling drag and gives like rubber past the end', () => {
    expect(cancelling(0)).toBe(0)
    expect(cancelling(-CANCEL / 2)).toBe(0.5)
    expect(cancelling(-500)).toBe(1)
    expect(rubber(20)).toBe(0)
    expect(rubber(-50)).toBe(-50)
    expect(rubber(-CANCEL - 100)).toBeCloseTo(-CANCEL - 35)
  })
})
