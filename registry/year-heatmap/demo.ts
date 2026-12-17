import type { DemoStep } from '../types'

// Wander through the summer, cross into autumn, then leave.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.2, y: 0.62 } },
  { do: 'move', to: { x: 0.62, y: 0.58 }, ms: 1300 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.4, y: 0.8 }, ms: 1000 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.5, y: 1.2 } },
]
