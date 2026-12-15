import { describe, expect, it } from 'vitest'
import { bubble, gather, jostle, loudest, ROOM, SIZE } from './bubbles'

const apart = (all: ReturnType<typeof gather>) =>
  Math.min(...all.flatMap((a, i) => all.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r)))

describe('join call bubbles', () => {
  it.each([1, 3, 5])('settles %s people inside the room without overlapping', (count) => {
    const all = gather(count)
    if (count > 1) expect(apart(all)).toBeGreaterThan(0)
    for (const b of all) {
      expect(b.x - b.r).toBeGreaterThan(ROOM.x)
      expect(b.x + b.r).toBeLessThan(ROOM.x + ROOM.w)
      expect(b.y - b.r).toBeGreaterThan(ROOM.y - 4)
      expect(b.y + b.r).toBeLessThan(ROOM.y + ROOM.h + 4)
    }
  })

  it('makes room for one more', () => {
    const all = [...gather(3), bubble(150, 240)]
    for (let i = 0; i < 600; i++) jostle(all, 1 / 120)
    expect(apart(all)).toBeGreaterThan(0)
    expect(all[3].r).toBeCloseTo(SIZE, 0)
  })

  it('tells who is talking', () => {
    expect(loudest([0.1, 0.8, 0.3])).toBe(1)
    expect(loudest([0.02, 0.05])).toBe(-1)
  })
})
