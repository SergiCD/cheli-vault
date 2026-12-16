import type { DemoStep } from '../types'

// Run along the year, stop on the summer peak, then leave.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.12, y: 0.75 } },
  { do: 'move', to: { x: 0.55, y: 0.75 }, ms: 1400 },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.9, y: 0.75 }, ms: 900 },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.5, y: 1.15 } },
]
