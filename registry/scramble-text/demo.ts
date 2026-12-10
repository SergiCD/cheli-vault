import type { DemoStep } from '../types'

// Hover to crack the name, step off, then hover again.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.5, y: 1.6 } },
  { do: 'move', to: { x: 0.5, y: 0.5 }, ms: 700 },
  { do: 'wait', ms: 1600 },
  { do: 'move', to: { x: 0.5, y: 1.6 }, ms: 600 },
  { do: 'wait', ms: 500 },
  { do: 'move', to: { x: 0.6, y: 0.5 }, ms: 600 },
  { do: 'wait', ms: 1400 },
  { do: 'move', to: { x: 0.6, y: 1.6 }, ms: 600 },
]
