import type { DemoStep } from '../types'

// Pick the bottom note up by its corner, carry it across, fling it to the
// left so it bounces off the edge, then tap the first one.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.4, y: 0.52 } },
  { do: 'wait', ms: 300 },
  {
    do: 'drag',
    path: [
      { x: 0.55, y: 0.48 },
      { x: 0.7, y: 0.5 },
      { x: 0.62, y: 0.6 },
      { x: 0.3, y: 0.62 },
    ],
    ms: 1200,
  },
  { do: 'wait', ms: 1200 },
  { do: 'click', at: { x: 0.3, y: 0.22 } },
  { do: 'wait', ms: 800 },
]
