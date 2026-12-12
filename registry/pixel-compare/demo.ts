import type { DemoStep } from '../types'

// Sweep the band across the photo and back, then leave it in the middle.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.5, y: 0.45 } },
  {
    do: 'drag',
    path: [
      { x: 0.12, y: 0.5 },
      { x: 0.9, y: 0.4 },
      { x: 0.45, y: 0.5 },
    ],
    ms: 3200,
  },
  { do: 'wait', ms: 600 },
]
