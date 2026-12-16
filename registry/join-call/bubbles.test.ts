import { describe, expect, it } from 'vitest'
import { bubble, DOOR, gather, jostle, loudest, places, ROOM, SIZE } from './bubbles'

const apart = (all: ReturnType<typeof gather>) =>
  Math.min(...all.flatMap((a, i) => all.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r)))

describe('join call bubbles', () => {
  it.each([1, 2, 3])('sits %s people in one row inside the room', (count) => {
    const all = gather(count)
    if (count > 1) expect(apart(all)).toBeGreaterThan(0)
    for (const b of all) {
      expect(b.y).toBe(all[0].y)
      expect(b.x - b.r).toBeGreaterThan(ROOM.x)
      expect(b.x + b.r).toBeLessThan(ROOM.x + ROOM.w)
      expect(b.y - b.r).toBeGreaterThan(ROOM.y)
      expect(b.y + b.r).toBeLessThan(ROOM.y + ROOM.h)
    }
  })

  it('makes room for you in the middle', () => {
    const all = gather(2)
    const seats = places(2, true)
    all.forEach((b, i) => (b.home = seats.others[i]))
    const you = { ...bubble(DOOR.x, DOOR.y, 8), home: seats.you }
    for (let i = 0; i < 600; i++) jostle([...all, you], 1 / 120)
    expect(apart([...all, you])).toBeGreaterThan(0)
    expect(you.r).toBeCloseTo(SIZE, 0)
    expect(all[0].x).toBeLessThan(you.x)
    expect(all[1].x).toBeGreaterThan(you.x)
  })

  it('comes to rest when nobody touches it', () => {
    const all = gather(3)
    all[0].vx = 300
    for (let i = 0; i < 360; i++) jostle(all, 1 / 120)
    for (const b of all) expect(Math.hypot(b.vx, b.vy)).toBeLessThan(0.5)
  })

  it('tells who is talking', () => {
    expect(loudest([0.1, 0.8, 0.3])).toBe(1)
    expect(loudest([0.02, 0.05])).toBe(-1)
  })
})
