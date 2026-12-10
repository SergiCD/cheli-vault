import type { DemoStep } from '../types'

// Glide across the slices, left to right, opening each on the way.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.08, y: 0.5 } },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.3, y: 0.5 }, ms: 700 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.7, y: 0.5 }, ms: 900 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.95, y: 0.5 }, ms: 700 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.95, y: 1.3 } },
]
