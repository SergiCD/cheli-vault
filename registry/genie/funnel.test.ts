import { describe, expect, it } from 'vitest'
import { type Pour, rowAt, spanOf } from './funnel'

const still: Pour = {
  from: { x: 10, y: 20, w: 280, h: 200 },
  to: { x: 200, y: 260, w: 50, h: 50 },
  neck: 0,
  sink: 0,
}

describe('funnel', () => {
  it('is a plain window before it moves', () => {
    expect(spanOf(still)).toEqual({ top: 20, bottom: 220 })
    for (const y of [20, 90, 220]) expect(rowAt(y, still)).toEqual({ x: 10, w: 280 })
  })

  it('ends exactly on its slot', () => {
    const gone = { ...still, neck: 1, sink: 1 }
    expect(spanOf(gone)).toEqual({ top: 260, bottom: 310 })
    expect(rowAt(260, gone)).toEqual({ x: 200, w: 50 })
    expect(rowAt(310, gone)).toEqual({ x: 200, w: 50 })
  })

  it('only gets narrower on the way down', () => {
    const half = { ...still, neck: 1 }
    let last = Infinity
    for (let y = 20; y <= 310; y += 10) {
      const { w } = rowAt(y, half)
      expect(w).toBeLessThanOrEqual(last)
      last = w
    }
  })
})
