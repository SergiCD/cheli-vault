import type { DemoStep } from '../types'

// Rest on the seal so it speeds up, leave so it slows down, then pause it and
// set it turning again.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.55, y: 0.5 } },
  { do: 'wait', ms: 1800 },
  { do: 'move', to: { x: 1.25, y: 0.9 } },
  { do: 'wait', ms: 1200 },
  { do: 'click', at: { x: 0.5, y: 0.5 } },
  { do: 'wait', ms: 1000 },
  { do: 'click' },
  { do: 'move', to: { x: 1.25, y: 0.9 } },
]
