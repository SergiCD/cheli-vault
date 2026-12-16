import type { DemoStep } from '../types'

// Pull the food out of the ring, then tap the leisure, then let go in the middle.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.31, y: 0.74 } },
  {
    do: 'drag',
    path: [
      { x: 0.31, y: 0.74 },
      { x: 0.2, y: 0.88 },
    ],
    ms: 500,
  },
  { do: 'wait', ms: 1400 },
  { do: 'click', at: { x: 0.29, y: 0.28 } },
  { do: 'wait', ms: 1400 },
  { do: 'click', at: { x: 0.5, y: 0.5 } },
]
