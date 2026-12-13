import type { DemoStep } from '../types'

// Take the band up high, sweep it both ways, and throw it to the right.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.5, y: 0.35 } },
  {
    do: 'drag',
    path: [
      { x: 0.82, y: 0.35 },
      { x: 0.2, y: 0.6 },
      { x: 0.5, y: 0.5 },
    ],
    ms: 1900,
  },
  { do: 'wait', ms: 900 },
]
