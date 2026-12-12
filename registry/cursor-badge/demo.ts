import type { DemoStep } from '../types'

// Cross the photo so the badge follows, open the project, then close it.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.3, y: 0.35 }, ms: 800 },
  { do: 'move', to: { x: 0.7, y: 0.5 }, ms: 700 },
  { do: 'wait', ms: 900 },
  { do: 'click' },
  { do: 'wait', ms: 1600 },
  { do: 'move', to: { x: 0.78, y: 0.82 }, ms: 800 },
  { do: 'wait', ms: 900 },
  { do: 'click' },
  { do: 'wait', ms: 900 },
  { do: 'move', to: { x: 1.25, y: 0.9 } },
]
