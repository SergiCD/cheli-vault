import { describe, expect, it } from 'vitest'
import { PILL, stack } from './stack'

const pill = (open = 0, squash = 0) => ({ open, squash, panel: 100 })

describe('stack', () => {
  it('piles closed pills evenly', () => {
    const { placed, height } = stack([pill(), pill(), pill()], 0)
    expect(placed.map((p) => p.height)).toEqual([PILL, PILL, PILL])
    expect(placed[2].y - placed[1].y).toBe(placed[1].y - placed[0].y)
    expect(height).toBe(placed[2].y + PILL)
  })

  it('gives the open one its whole panel and thins the rest', () => {
    const { placed } = stack([pill(), pill(1), pill()], 1)
    expect(placed[1].height).toBe(PILL + 100)
    expect(placed[0].height).toBeLessThan(PILL)
    expect(placed[1].width).toBeGreaterThan(placed[0].width)
  })

  it('never overlaps them, however hard they are squashed', () => {
    for (const squash of [-0.3, -0.1, 0, 0.2, 0.6]) {
      const { placed } = stack([pill(1.2, squash), pill(-0.3, squash), pill(0, squash)], 1)
      for (let i = 1; i < placed.length; i++)
        expect(placed[i].y).toBeGreaterThan(placed[i - 1].y + placed[i - 1].height)
    }
  })
})
