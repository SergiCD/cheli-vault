import { describe, expect, it } from 'vitest'
import { boundsOf, draw, lift, nibOf, touch } from './ink'

const line = (ms: number, smooth = 0) => {
  const nib = nibOf(50, smooth)
  const { pen, dot } = touch(0, 0, 0, nib)
  const stroke = [dot]
  for (let i = 1; i <= 20; i++) stroke.push(...draw(pen, i * 10, i % 2 ? 4 : -4, i * ms, nib))
  return { pen, stroke }
}

describe('ink', () => {
  it('draws thinner the faster it goes', () => {
    const middle = (ms: number) => line(ms).stroke[60].w
    expect(middle(4)).toBeLessThan(middle(60))
  })

  it('calms a shaky hand', () => {
    const sway = (smooth: number) => {
      const ys = line(16, smooth)
        .stroke.slice(40)
        .map((d) => d.y)
      return Math.max(...ys) - Math.min(...ys)
    }
    expect(sway(80)).toBeLessThan(sway(0) * 0.8)
  })

  it('ends where the hand did, in a point', () => {
    const { pen, stroke } = line(16, 80)
    lift(pen, stroke)
    const end = stroke[stroke.length - 1]
    expect(end.x).toBeCloseTo(200, 3)
    expect(end.w).toBeLessThan(stroke[stroke.length - 15].w * 0.5)
  })

  it('lays nothing when the hand stays still', () => {
    const nib = nibOf(50, 50)
    const { pen } = touch(5, 5, 0, nib)
    expect(draw(pen, 5, 5, 30, nib)).toEqual([])
  })

  it('knows how big the signature is', () => {
    expect(boundsOf([])).toBeNull()
    const { stroke } = line(16)
    expect(boundsOf([stroke])).toMatchObject({ x: 0, w: 200 })
  })
})
