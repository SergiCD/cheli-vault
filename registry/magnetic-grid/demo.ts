import type { DemoStep } from '../types'

// Draw the needles round with the cursor, then click to send a ripple.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.2, y: 0.3 }, ms: 600 },
  { do: 'move', to: { x: 0.8, y: 0.7 }, ms: 1600 },
  { do: 'move', to: { x: 0.45, y: 0.5 }, ms: 900 },
  { do: 'click' },
  { do: 'wait', ms: 1400 },
  { do: 'move', to: { x: 1.2, y: 0.5 }, ms: 700 },
  { do: 'wait', ms: 800 },
]
