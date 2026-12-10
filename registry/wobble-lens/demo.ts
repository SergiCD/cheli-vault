import type { DemoStep } from '../types'

// Quick hops between the dog, the huts and the peaks: each stop overshoots
// and settles.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.55, y: 0.75 } },
  { do: 'wait', ms: 600 },
  { do: 'move', to: { x: 0.3, y: 0.38 }, ms: 260 },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.75, y: 0.2 }, ms: 260 },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.4, y: 0.82 }, ms: 260 },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 0.5, y: 1.2 }, ms: 400 },
]
