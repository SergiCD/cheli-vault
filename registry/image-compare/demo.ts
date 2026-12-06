import type { DemoStep } from '../types'

// Take the knob, sweep the line right, then left, then back to the middle.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.cmp-knob' } },
  {
    do: 'drag',
    path: [
      { x: 0.85, y: 0.5 },
      { x: 0.15, y: 0.5 },
      { x: 0.5, y: 0.5 },
    ],
    ms: 2400,
  },
]
