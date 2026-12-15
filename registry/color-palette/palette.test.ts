import { describe, expect, it } from 'vitest'
import { contrast, darkText, fit, generate, hex, seeded, spread, toRgb } from './palette'

const white = { l: 1, c: 0, h: 0 }
const black = { l: 0, c: 0, h: 0 }

describe('color palette', () => {
  it('turns OKLCH into the right sRGB', () => {
    expect([hex(white), hex(black)]).toEqual(['#FFFFFF', '#000000'])
    // a known red: oklch(0.628 0.2577 29.23) is #FF0000
    expect(hex({ l: 0.628, c: 0.2577, h: 29.23 })).toBe('#FF0000')
  })

  it('measures contrast as WCAG does', () => {
    expect(contrast(white, black)).toBeCloseTo(21)
    expect(contrast(black, white)).toBeCloseTo(21)
    expect([darkText(white), darkText(black)]).toEqual([true, false])
  })

  it('keeps a colour inside what a screen can show', () => {
    const toned = fit({ l: 0.9, c: 0.3, h: 150 })
    expect(toned.c).toBeLessThan(0.3)
    toRgb(toned).forEach((v) => expect(v).toBeGreaterThanOrEqual(-0.001))
  })

  it.each([1, 2, 3, 4, 5, 6])('makes a palette with enough contrast (seed %s)', (seed) => {
    const { colours, scheme } = generate([null, null, null, null, null], { random: seeded(seed * 7919), least: 4.5 })
    expect(colours).toHaveLength(5)
    expect(spread(colours)).toBeGreaterThanOrEqual(4.5)
    expect(scheme).toBeTruthy()
  })

  it('leaves the locked colours where they are and follows their hue', () => {
    const kept = { l: 0.5, c: 0.1, h: 140 }
    const { colours } = generate([null, kept, null, null, null], { scheme: 'Monocromo', random: seeded(42) })
    expect(colours[1]).toBe(kept)
    colours.forEach((colour) => expect(Math.abs(colour.h - 140)).toBeLessThan(6))
  })
})
