import { describe, expect, it } from 'vitest'
import { calendar, dayAt, levels, pull, streaks } from './heat'

describe('year heat map', () => {
  it('lays every day of the year out by month, Monday first', () => {
    const days = calendar(2026)
    expect(days).toHaveLength(365)
    // 1 January 2026 is a Thursday
    expect(days[0]).toMatchObject({ month: 0, col: 3, row: 0 })
    // Monday 5 January starts the second week
    expect(days[4]).toMatchObject({ col: 0, row: 1 })
    expect(days[364]).toMatchObject({ month: 11 })
    expect(calendar(2028)).toHaveLength(366)
  })

  it('shades by quarters of the biggest value', () => {
    expect(levels([0, 1, 25, 26, 50, 100])).toEqual([0, 1, 1, 2, 2, 4])
    expect(levels([0, 0])).toEqual([0, 0])
  })

  it('counts the longest run and the one going on', () => {
    expect(streaks([1, 1, 0, 1, 1, 1, 0, 2, 2])).toEqual({ longest: 3, current: 2 })
    expect(streaks([1, 0])).toEqual({ longest: 1, current: 0 })
  })

  it('finds the closest day in the month under the point', () => {
    const days = [
      { x: 0, y: 0, month: 0 },
      { x: 10, y: 0, month: 0 },
      { x: 12, y: 0, month: 1 },
    ]
    expect(dayAt(days, 11, 0, 0)).toBe(1)
    expect(dayAt(days, 11, 0, 1)).toBe(2)
    expect(dayAt(days, 11, 0, 5)).toBe(-1)
  })

  it('springs past its goal and lands on it', () => {
    const spring = { at: 0, speed: 0 }
    let over = false
    let steps = 0
    while (pull(spring, 1, 1 / 240, 600, 22) && steps++ < 2400) over ||= spring.at > 1.01
    expect(over).toBe(true)
    expect(spring.at).toBe(1)
  })
})
