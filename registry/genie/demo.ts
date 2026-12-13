import type { DemoStep } from '../types'

// Put it away, open another, swap it for a third, then pour that one in by hand.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.genie-slot:nth-child(3)' } },
  { do: 'wait', ms: 1700 },
  { do: 'click', at: { target: '.genie-slot:nth-child(2)' } },
  { do: 'wait', ms: 1700 },
  { do: 'move', to: { x: 0.5, y: 0.3 }, ms: 500 },
  {
    do: 'drag',
    path: [
      { x: 0.56, y: 0.46 },
      { x: 0.46, y: 0.56 },
      { x: 0.44, y: 0.6 },
    ],
    ms: 1100,
  },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.genie-slot:nth-child(1)' } },
  { do: 'wait', ms: 1200 },
]
