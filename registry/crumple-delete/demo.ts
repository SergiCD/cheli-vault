import type { DemoStep } from '../types'

// Throw it away with the bin, take it back, then carry it there by hand.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.bin-can' } },
  { do: 'wait', ms: 2000 },
  { do: 'click', at: { target: '.bin-undo button' } },
  { do: 'wait', ms: 2000 },
  { do: 'move', to: { x: 0.5, y: 0.3 }, ms: 400 },
  {
    do: 'drag',
    path: [
      { x: 0.66, y: 0.42 },
      { x: 0.52, y: 0.68 },
    ],
    ms: 1300,
  },
  { do: 'wait', ms: 1600 },
  { do: 'click', at: { target: '.bin-undo button' } },
  { do: 'wait', ms: 1600 },
]
