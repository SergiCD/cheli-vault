import { describe, expect, it } from 'vitest'
import { bump, edges, limits, partAt, percents, pull, resize, rubber, valley } from './split'

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0)

describe('budget split', () => {
  it('ends every part where the next one starts', () => {
    expect(edges([0.5, 0.25, 0.25])).toEqual([0.5, 0.75, 1])
  })

  it('shares what is left among the later parts, in proportion', () => {
    const next = resize([0.4, 0.2, 0.2, 0.2], 0, 0.6, 0)
    expect(next[0]).toBeCloseTo(0.6)
    next.slice(1).forEach((share) => expect(share).toBeCloseTo(0.4 / 3))
    expect(sum(next)).toBeCloseTo(1)
  })

  it('leaves the earlier parts as they are', () => {
    const next = resize([0.4, 0.2, 0.3, 0.1], 1, 0.5, 0.05)
    expect(next[0]).toBe(0.4)
    expect(next[1]).toBeCloseTo(0.1)
    expect(next[2] / next[3]).toBeGreaterThan(2)
    expect(sum(next)).toBeCloseTo(1)
  })

  it('never makes a part smaller than the least', () => {
    const next = resize([0.4, 0.2, 0.3, 0.1], 0, 0.99, 0.05)
    expect(next[0]).toBeCloseTo(0.85)
    next.forEach((share) => expect(share).toBeGreaterThanOrEqual(0.05 - 1e-9))
    expect(limits([0.4, 0.2, 0.3, 0.1], 1, 0.05)).toEqual([0.45, 0.9])
  })

  it('rounds to whole percentages that add up to 100', () => {
    expect(percents([1 / 3, 1 / 3, 1 / 3])).toEqual([34, 33, 33])
    expect(sum(percents([0.123, 0.456, 0.421]))).toBe(100)
  })

  it('gives a little past its limits', () => {
    expect([rubber(0.5, 0.1, 0.9), rubber(1, 0.1, 0.9), rubber(0, 0.1, 0.9)].map((v) => +v.toFixed(3))).toEqual([
      0.5, 0.922, 0.078,
    ])
  })

  it('springs to its goal', () => {
    const spring = { at: 0, speed: 0 }
    let steps = 0
    while (pull(spring, 1, 1 / 240, 520, 23) && steps++ < 2400);
    expect(spring.at).toBe(1)
  })

  it('tells which part a point belongs to', () => {
    const ends = [0.4, 0.62, 0.75, 1]
    expect([0, 0.39, 0.41, 0.7, 0.99, 1].map((at) => partAt(at, ends))).toEqual([0, 0, 1, 2, 3, 3])
  })

  it('sinks the marks at an edge and leaves the rest standing', () => {
    expect(valley(0)).toBeCloseTo(0.14)
    expect(valley(4)).toBeGreaterThan(valley(2))
    expect(valley(20)).toBe(1)
  })

  it('lifts the marks under the hand the most', () => {
    expect(bump(0, 0.5)).toBe(0.5)
    expect(bump(16, 0.5)).toBeLessThan(0.5)
    expect(bump(80, 0.5)).toBeLessThan(0.01)
  })
})
