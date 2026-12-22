import { describe, expect, it } from 'vitest'
import { FACE, LOGO, outline, STRAIGHT } from './mark'

const cuts = (path: string) => path.split('M').length - 1

describe('mark', () => {
  it('draws both shapes with the same curves', () => {
    expect(FACE).toHaveLength(LOGO.length)
    // A start point, then three points per curve.
    expect((LOGO.length / 2 - 1) % 3).toBe(0)
  })

  it('closes both shapes where they start', () => {
    for (const shape of [LOGO, FACE]) expect(shape.slice(-2)).toEqual(shape.slice(0, 2))
  })

  it('is the plain logo asleep, with no eyes', () => {
    expect(outline(0)).toMatch(new RegExp(`^M${LOGO[0]} ${LOGO[1]}C`))
    expect(cuts(outline(0))).toBe(1)
  })

  it('is the face awake, with two eyes', () => {
    expect(outline(1)).toMatch(new RegExp(`^M${FACE[0]} ${FACE[1]}C`))
    expect(cuts(outline(1))).toBe(3)
  })

  it('keeps a slit when it blinks', () => {
    expect(outline(1, { ...STRAIGHT, lids: 0 })).toContain('a14 1.5 ')
  })
})
