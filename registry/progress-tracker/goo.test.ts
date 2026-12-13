import { describe, expect, it } from 'vitest'
import { goo, neckOf, swell } from './goo'

describe('goo', () => {
  it('is as thick as the drop while it is whole', () => {
    expect(neckOf({ x: 40, r: 26 }, { x: 40, r: 26 })).toBe(26)
  })

  it('thins as the drops part, but never breaks', () => {
    const necks = [0, 30, 60, 90, 130, 400].map((x) => neckOf({ x: 0, r: 20 }, { x, r: 20 }))
    for (let i = 1; i < necks.length; i++) expect(necks[i]).toBeLessThanOrEqual(necks[i - 1])
    expect(necks.at(-1)).toBeGreaterThan(0)
  })

  it('draws the same whichever way it is pulled', () => {
    const a = { x: 10, r: 12 }
    const b = { x: 90, r: 24 }
    expect(goo(a, b, 32)).toBe(goo(b, a, 32))
  })
})

describe('swell', () => {
  it('is whole on a step, gone halfway, and never grows on the way out', () => {
    const sizes = [0, 10, 20, 30, 42].map((away) => swell(away, 84))
    expect(sizes[0]).toBe(1)
    expect(sizes.at(-1)).toBe(0)
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeLessThanOrEqual(sizes[i - 1])
    expect(swell(-20, 84)).toBe(swell(20, 84))
  })
})
