import { describe, expect, it } from 'vitest'
import { arrives, RADIUS, RUN, spokes, squash, turnAt } from './roll'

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

  it('turns the spokes into a tick from any position', () => {
    for (const turn of [0, 1.3, 9.1]) {
      const [short, long, gone] = spokes(turn, 1)
      short.slice(2).forEach((v, i) => expect(v).toBeCloseTo(long[i]))
      gone.forEach((v) => expect(v).toBeCloseTo(0))
    }
    const [bar] = spokes(0, 0)
    expect(Math.hypot(bar[0] - bar[2], bar[1] - bar[3])).toBeCloseTo(28)
  })
})
