import type { DemoStep } from '../types'

// Warm the arcs on the way across, then drop two waves.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.2, y: 0.6 } },
  { do: 'move', to: { x: 0.45, y: 0.4 }, ms: 900 },
  { do: 'click' },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.75, y: 0.55 }, ms: 900 },
  { do: 'click' },
  { do: 'wait', ms: 1200 },
  { do: 'move', to: { x: 0.75, y: 1.3 }, ms: 600 },
]
