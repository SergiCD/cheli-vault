import { describe, expect, it } from 'vitest'
import { IMPACT, bounce, keyframes, stretch, weigh } from './verbs'

describe('the headline verbs', () => {
  it.each([
    ['weigh', weigh()],
    ['bounce', bounce()],
    ['stretch', stretch()],
  ])('%s starts and ends at rest', (_, move) => {
    const rest = { y: 0, sx: 1, sy: 1 }
    expect(move.frames[0]).toEqual(rest)
    expect(move.frames.at(-1)).toEqual(rest)
    // The last step is too small to be seen as a jump.
    const last = move.frames.at(-2)!
    expect(Math.abs(last.y)).toBeLessThan(0.02)
    expect(Math.abs(last.sx - 1)).toBeLessThan(0.02)
    expect(Math.abs(last.sy - 1)).toBeLessThan(0.02)
  })

  it('never sinks below the line', () => {
    for (const { y } of [...weigh().frames, ...bounce().frames]) expect(y).toBeLessThanOrEqual(0.0001)
  })

  it('squashes the heavy word when it lands, not before', () => {
    const { frames, duration } = weigh()
    const flattest = frames.reduce((low, pose, i) => (pose.sy < frames[low].sy ? i : low), 0)
    const at = (flattest / (frames.length - 1)) * duration
    expect(at).toBeGreaterThanOrEqual(IMPACT - 0.02)
    expect(at).toBeLessThan(IMPACT + 0.05)
  })

  it('writes transforms in ems', () => {
    expect(keyframes(stretch())[0].transform).toBe('translateY(0.0000em) scale(1.0000, 1.0000)')
  })
})
