import { describe, expect, it } from 'vitest'
import { averages, CLEAR, LEVELS, makeBlocks, pieceAt, step } from './blocks'

const COLS = 8
const ROWS = 10
const BAND = 2.5

/** Let the springs run until they rest. */
function settle(blocks: ReturnType<typeof makeBlocks>, front: number) {
  for (let i = 0; i < 1200; i++) if (!step(blocks, front, BAND, 1 / 60)) return i
  throw new Error('the blocks never rest')
}

describe('step', () => {
  it('is all blocks with the band past the right, all photo past the left', () => {
    const blocks = makeBlocks(COLS, ROWS)
    settle(blocks, -CLEAR * BAND)
    expect(blocks.every((l) => l.open.every((o) => o === 1))).toBe(true)
    settle(blocks, COLS + CLEAR * BAND)
    expect(blocks.every((l) => l.open.every((o) => o === 0))).toBe(true)
  })

  it('never opens a piece of a block that is still whole', () => {
    const blocks = makeBlocks(COLS, ROWS)
    settle(blocks, COLS / 2)
    for (let l = 1; l < LEVELS; l++)
      blocks[l].open.forEach((open, i) => {
        if (!open) return
        const col = i % blocks[l].cols
        const row = (i - col) / blocks[l].cols
        expect(blocks[l - 1].open[(row >> 1) * blocks[l - 1].cols + (col >> 1)]).toBe(1)
      })
  })

  it('jumps straight to the end when asked', () => {
    const blocks = makeBlocks(COLS, ROWS)
    expect(step(blocks, -CLEAR * BAND, BAND, 0, true)).toBe(false)
    expect(blocks.every((l) => l.open.every((o) => o === 1))).toBe(true)
  })
})

describe('pieceAt', () => {
  it('covers the whole block when closed and when open', () => {
    for (const open of [0, 1])
      for (const dx of [-1, 1]) {
        const piece = pieceAt(open, dx, 1, 0.7)
        expect(Math.abs(piece.x) + Math.abs(piece.y) + Math.abs(piece.turn)).toBe(0)
        expect(piece.scale).toBe(1)
      }
  })
})

describe('averages', () => {
  it('gives each block the mean of its pixels, at every size', () => {
    // 16 × 16, black on the left half and white on the right
    const pixels = new Uint8ClampedArray(16 * 16 * 4)
    for (let i = 0; i < 256; i++) pixels.fill(i % 16 < 8 ? 0 : 255, i * 4, i * 4 + 4)
    const blocks = makeBlocks(1, 1)
    const colours = averages(pixels, 16, 16, blocks, 16)
    expect(colours[0][0]).toBeCloseTo(127.5)
    expect([colours[1][0], colours[1][3]]).toEqual([0, 255])
    expect(colours[LEVELS - 1]).toHaveLength(64 * 3)
  })
})
