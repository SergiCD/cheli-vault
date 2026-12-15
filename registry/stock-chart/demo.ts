import type { DemoStep } from '../types'

// Go through the ranges, then read the year from side to side.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.stock-ranges button:nth-of-type(2)' } },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: { target: '.stock-ranges button:nth-of-type(4)' } },
  { do: 'wait', ms: 1000 },
  { do: 'move', to: { x: 0.3, y: 0.6 } },
  { do: 'move', to: { x: 0.8, y: 0.6 }, ms: 1500 },
  { do: 'move', to: { x: 0.5, y: 1.1 } },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.stock-ranges button:nth-of-type(1)' } },
]
