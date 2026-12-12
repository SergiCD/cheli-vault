import type { DemoStep } from '../types'

// Rest on the seal so it speeds up and the picture leans after the cursor,
// then stamp it twice.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.3, y: 0.35 }, ms: 700 },
  { do: 'move', to: { x: 0.72, y: 0.4 }, ms: 900 },
  { do: 'move', to: { x: 0.5, y: 0.72 }, ms: 700 },
  { do: 'click', at: { x: 0.5, y: 0.5 } },
  { do: 'wait', ms: 1000 },
  { do: 'click' },
  { do: 'wait', ms: 1100 },
  { do: 'move', to: { x: 1.25, y: 0.9 } },
]
