import { describe, expect, it } from 'vitest'
import { ballOf, crumple, sheetOf } from './paper'

const sheet = sheetOf(190, 210, 14, 16)
const points = (crush: number, worn = 0) => {
  const out = crumple(sheet, crush, worn, new Float32Array(sheet.crease.length * 3))
  return Array.from({ length: sheet.crease.length }, (_, i) => [...out.slice(i * 3, i * 3 + 3)])
}

describe('crumple', () => {
  it('leaves a new sheet flat', () => {
    points(0).forEach(([x, y, z], i) => {
      expect(x).toBeCloseTo(sheet.flat[i * 2], 1)
      expect(y).toBeCloseTo(sheet.flat[i * 2 + 1], 1)
      expect(Math.abs(z)).toBeLessThan(0.1)
    })
  })

  it('ends as a ball with nothing sticking out', () => {
    const ball = ballOf(sheet)
    for (const p of points(1)) {
      expect(Math.hypot(...p)).toBeGreaterThan(ball * 0.6)
      expect(Math.hypot(...p)).toBeLessThan(ball * 1.4)
    }
  })

  it('keeps some creases once it has been opened again', () => {
    const lifts = points(0, 1).map(([, , z]) => Math.abs(z))
    expect(Math.max(...lifts)).toBeGreaterThan(1)
    expect(Math.max(...lifts)).toBeLessThan(4)
  })

  it('gets smaller with every squeeze', () => {
    const reach = [0, 0.4, 0.7, 1].map((c) => Math.max(...points(c).map(([x, y]) => Math.hypot(x, y))))
    for (let i = 1; i < reach.length; i++) expect(reach[i]).toBeLessThan(reach[i - 1])
  })
})
