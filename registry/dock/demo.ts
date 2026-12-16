import type { DemoStep } from '../types'

// Sweep along the dock, open the music, then leave.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.08, y: 0.88 } },
  { do: 'move', to: { x: 0.72, y: 0.88 }, ms: 1300 },
  { do: 'move', to: { x: 0.4, y: 0.88 }, ms: 800 },
  { do: 'click' },
  { do: 'wait', ms: 1400 },
  { do: 'move', to: { x: 0.45, y: 1.4 }, ms: 500 },
]
