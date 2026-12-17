import { describe, expect, it } from 'vitest'
import { BARS, cardAt, clock, coverAt, facing, glyph, partsAt, STAGE, waveform, wrap } from './player'

describe('song player', () => {
  it.each([0, 0.5, 1])('keeps everything inside the card (open: %s)', (open) => {
    const [card, cover, parts] = [cardAt(open), coverAt(open), partsAt(open)]
    expect(card.x).toBeGreaterThanOrEqual(0)
    expect(card.h).toBeLessThanOrEqual(STAGE.h)
    expect(cover.x + cover.size).toBeLessThan(card.w)
    expect(cover.y + cover.size).toBeLessThan(card.h)
    expect(parts.line.x + parts.line.w).toBeLessThan(card.w)
    expect(parts.keys.x + parts.keys.apart + 15 * parts.keys.scale).toBeLessThan(card.w)
  })

  it('draws each song with its own steady waveform', () => {
    const first = waveform(0)
    expect(first).toHaveLength(BARS)
    expect(waveform(0)).toEqual(first)
    expect(waveform(1)).not.toEqual(first)
    for (const bar of first) {
      expect(bar).toBeGreaterThanOrEqual(0.3)
      expect(bar).toBeLessThanOrEqual(1)
    }
  })

  it('turns the cover one song every half turn', () => {
    expect(facing(0)).toEqual({ side: 0, angle: 0 })
    expect(facing(80)).toEqual({ side: 0, angle: 80 })
    expect(facing(100)).toEqual({ side: 1, angle: -80 })
    expect(facing(-180).side).toBe(-1)
  })

  it('draws two halves, as play and as pause', () => {
    expect(glyph(0).match(/Z/g)).toHaveLength(2)
    expect(glyph(0)).not.toBe(glyph(1))
  })

  it('writes the time and goes round the list', () => {
    expect([clock(0), clock(9.9), clock(75)]).toEqual(['0:00', '0:09', '1:15'])
    expect([wrap(3, 3), wrap(-1, 3)]).toEqual([0, 2])
  })
})
