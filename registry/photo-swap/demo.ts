import type { DemoStep } from '../types'

// Press one, then pull another up by hand.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.swap button:nth-of-type(3)' } },
  { do: 'wait', ms: 1000 },
  { do: 'move', to: { target: '.swap button:nth-of-type(2)' } },
  {
    do: 'drag',
    path: [
      { x: 0.42, y: 0.62 },
      { x: 0.5, y: 0.4 },
    ],
    ms: 1300,
  },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.swap button:nth-of-type(1)' } },
  { do: 'wait', ms: 700 },
]
