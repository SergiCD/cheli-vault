import type { ComponentProps } from 'react'
import { YearHeatmap } from './YearHeatmap'
import './YearHeatmap.css'

/** A small seeded random, so the invented year is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// An invented reader: more on weekends, a long summer, a quiet November and
// a streak running into the end of the year.
const random = seeded(2026)
const PAGES = Array.from({ length: 365 }, (_, i) => {
  const date = new Date(2026, 0, 1 + i)
  const weekend = date.getDay() === 0 || date.getDay() === 6
  const summer = date.getMonth() === 6 || date.getMonth() === 7
  const quiet = date.getMonth() === 10 && date.getDate() < 20
  if (i > 340) return Math.round(14 + random() * 30)
  if (quiet ? random() < 0.75 : random() < (summer ? 0.12 : 0.34)) return 0
  return Math.round((weekend || summer ? 30 : 12) + random() * (summer ? 60 : 34))
})

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof YearHeatmap>>) {
  return <YearHeatmap values={PAGES} {...props} />
}
