import { describe, expect, it } from 'vitest'
import { CARD, clearOf, leanOf, restOf, turnOver } from './pile'

describe('photo pile', () => {
  it('leaves the top print nearly straight and the rest crooked', () => {
    expect(Math.abs(restOf(0, leanOf(2)).turn)).toBeLessThan(Math.abs(restOf(1, leanOf(2)).turn))
    expect(restOf(0, leanOf(2))).toMatchObject({ x: 0, y: 0, scale: 1 })
  })

  it('spreads towards the side each print leans to', () => {
    for (const i of [0, 1, 2, 3, 4]) {
      const lean = leanOf(i)
      const shut = restOf(2, lean)
      const open = restOf(2, lean, 1)
      expect(Math.sign(shut.x)).toBe(Math.sign(lean))
      expect(Math.abs(open.x)).toBeGreaterThan(Math.abs(shut.x))
    }
  })

  it('carries a print past the edge of the pile, whichever way it goes', () => {
    for (const [dx, dy] of [
      [1, 0],
      [-3, 1],
      [0.2, -2],
      [0, 0],
    ]) {
      const to = clearOf(dx, dy)
      expect(Math.abs(to.x) > CARD.w || Math.abs(to.y) > CARD.h).toBe(true)
    }
  })

  it('goes round and comes back', () => {
    const order = [0, 1, 2, 3]
    expect(turnOver(order)).toEqual([1, 2, 3, 0])
    expect(turnOver(turnOver(order), -1)).toEqual(order)
  })
})
