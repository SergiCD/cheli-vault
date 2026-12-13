import { describe, expect, it } from 'vitest'
import { flow, heightAt, isCalm, plough, resample, splash, STEP, still, type Water } from './wave'

const run = (water: Water, seconds: number, calm = 1) => {
  for (let t = 0; t < seconds; t += STEP) flow(water, STEP, calm)
}
/** Where the water moves the most, 0 to 1: the front of the wave. */
const peak = ({ rise }: Water) => {
  const speeds = Array.from(rise, Math.abs)
  return speeds.indexOf(Math.max(...speeds)) / (rise.length - 1)
}

describe('wave slider water', () => {
  it('carries a splash along the row and back from the end', () => {
    const water = still(48)
    splash(water, 0, 200)
    run(water, 0.35)
    const out = peak(water)
    expect(out).toBeGreaterThan(0.25)
    run(water, 0.3)
    expect(peak(water)).toBeGreaterThan(out)
    run(water, 0.45)
    expect(peak(water)).toBeLessThan(0.8)
  })

  it('rises ahead of the hull and sinks behind it', () => {
    const water = still(40)
    plough(water, 0.5, 9000, 0.02)
    run(water, 0.02)
    expect(heightAt(water, 0.56)).toBeGreaterThan(0)
    expect(heightAt(water, 0.44)).toBeLessThan(0)
  })

  it.each([12, 64])('stays in its tray and goes calm with %i bars', (count) => {
    const water = still(count)
    splash(water, 0.3, 400)
    run(water, 0.5)
    expect(Math.max(...Array.from(water.up, Math.abs))).toBeLessThan(100)
    run(water, 8, 3)
    expect(isCalm(water)).toBe(true)
  })

  it('keeps its shape when the number of bars changes', () => {
    const water = still(30)
    splash(water, 0.5, 300)
    run(water, 0.1)
    const more = resample(water, 59)
    expect(heightAt(more, 0.4)).toBeCloseTo(heightAt(water, 0.4), 0)
  })
})
