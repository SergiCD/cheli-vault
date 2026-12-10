import type { DemoStep } from '../types'

// Drag to the end and keep pulling, let go; then the same past the start.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.44, y: 0.5 } },
  {
    do: 'drag',
    path: [
      { x: 0.7, y: 0.5 },
      { x: 0.88, y: 0.5 },
      { x: 1.12, y: 0.5 },
      { x: 1.2, y: 0.5 },
    ],
    ms: 1500,
  },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.6, y: 0.5 }, ms: 500 },
  {
    do: 'drag',
    path: [
      { x: 0.3, y: 0.5 },
      { x: 0.12, y: 0.5 },
      { x: -0.12, y: 0.5 },
      { x: -0.2, y: 0.5 },
    ],
    ms: 1500,
  },
  { do: 'wait', ms: 900 },
]
