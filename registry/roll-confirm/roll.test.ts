import { describe, expect, it } from 'vitest'
import { arrives, arrow, notch, RADIUS, RUN, squash, turnAt } from './roll'

describe('roll to confirm', () => {
  it('turns once for every time round the rim', () => {
    expect(turnAt(2 * Math.PI * RADIUS)).toBeCloseTo(2 * Math.PI)
  })

  it('lays the letters flat as it goes over them', () => {
    expect(squash(200)).toMatchObject({ tall: 1, seen: 1 })
    expect(squash(5).lean).toBeLessThan(0)
    expect(squash(-40)).toMatchObject({ tall: 0, seen: 0 })
  })

  it('arrives when it is close or thrown', () => {
    expect([arrives(RUN * 0.9, 0), arrives(RUN * 0.5, 0), arrives(RUN * 0.5, 900)]).toEqual([true, false, true])
  })

  it('folds the arrow into a tick', () => {
    const [short, long, gone] = arrow(1)
    short.slice(2).forEach((v, i) => expect(v).toBeCloseTo(long[i]))
    expect(Math.hypot(gone[0] - gone[2], gone[1] - gone[3])).toBeCloseTo(0)
    const [, shaft] = arrow(0)
    expect(Math.hypot(shaft[0] - shaft[2], shaft[1] - shaft[3])).toBeCloseTo(16)
  })

  it('carries the mark round with the wheel', () => {
    expect(notch(0).y).toBeLessThan(0)
    expect(notch(Math.PI).y).toBeGreaterThan(0)
    expect(Math.hypot(notch(1.2).x, notch(1.2).y)).toBeCloseTo(17.5)
  })
})
