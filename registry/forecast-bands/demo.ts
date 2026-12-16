import type { DemoStep } from '../types'

// Read the past year, cross today and look as far ahead as it goes.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.25, y: 0.7 } },
  { do: 'move', to: { x: 0.55, y: 0.7 }, ms: 900 },
  { do: 'move', to: { x: 0.92, y: 0.7 }, ms: 1600 },
  { do: 'wait', ms: 1200 },
  { do: 'move', to: { x: 0.5, y: 1.15 } },
]
