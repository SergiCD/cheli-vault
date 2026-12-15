import type { DemoStep } from '../types'

// Join, raise a hand, push someone around and hang up.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.call-main' } },
  { do: 'wait', ms: 1500 },
  { do: 'click', at: { target: '.call-side:nth-child(2)' } },
  { do: 'wait', ms: 1200 },
  { do: 'move', to: { target: '.call li:first-child' } },
  {
    do: 'drag',
    path: [
      { x: 0.5, y: 0.5 },
      { x: 0.3, y: 0.6 },
    ],
    ms: 900,
  },
  { do: 'wait', ms: 700 },
  { do: 'click', at: { target: '.call-main' } },
  { do: 'wait', ms: 900 },
]
