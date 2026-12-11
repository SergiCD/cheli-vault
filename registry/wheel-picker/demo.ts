import type { DemoStep } from '../types'

// Throw the hours up so they spin and settle, then tap a minute below.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.28, y: 0.7 }, ms: 600 },
  { do: 'drag', path: [{ x: 0.28, y: 0.2 }], ms: 180 },
  { do: 'wait', ms: 1400 },
  { do: 'move', to: { x: 0.74, y: 0.7 }, ms: 500 },
  { do: 'click' },
  { do: 'wait', ms: 900 },
]
