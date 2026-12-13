import type { DemoStep } from '../types'

// Lead the light round the card, choose it, then let it go.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.97, y: 0.3 }, ms: 500 },
  { do: 'move', to: { x: 0.85, y: 0.95 }, ms: 450 },
  { do: 'move', to: { x: 0.1, y: 0.97 }, ms: 550 },
  { do: 'move', to: { x: 0.03, y: 0.3 }, ms: 450 },
  { do: 'wait', ms: 500 },
  { do: 'click', at: { target: 'button' } },
  { do: 'wait', ms: 2200 },
  { do: 'click', at: { target: 'button' } },
  { do: 'wait', ms: 1200 },
]
