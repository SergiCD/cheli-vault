import type { DemoStep } from '../types'

// Sign with a loop and a flourish, let the slip close, then press it to
// watch the line run back.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.16, y: 0.62 } },
  {
    do: 'drag',
    path: [
      { x: 0.3, y: 0.2 },
      { x: 0.26, y: 0.66 },
      { x: 0.4, y: 0.38 },
      { x: 0.44, y: 0.6 },
      { x: 0.54, y: 0.4 },
      { x: 0.57, y: 0.6 },
      { x: 0.86, y: 0.34 },
    ],
    ms: 1500,
  },
  { do: 'wait', ms: 2500 },
  { do: 'click', at: { target: '.slip-done' } },
  { do: 'wait', ms: 1200 },
]
