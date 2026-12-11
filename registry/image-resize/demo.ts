import type { DemoStep } from '../types'

// Reframe it as portrait, then landscape, then back to square.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.irz-portrait' }, ms: 600 },
  { do: 'click' },
  { do: 'wait', ms: 1100 },
  { do: 'move', to: { target: '.irz-landscape' }, ms: 600 },
  { do: 'click' },
  { do: 'wait', ms: 1100 },
  { do: 'move', to: { target: '.irz-square' }, ms: 500 },
  { do: 'click' },
  { do: 'wait', ms: 1000 },
]
