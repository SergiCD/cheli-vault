import type { DemoStep } from '../types'

// A short press that drains back, then a full hold to the end.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.5, y: 0.5 }, ms: 600 },
  { do: 'drag', path: [{ x: 0.51, y: 0.5 }], ms: 600 },
  { do: 'wait', ms: 700 },
  { do: 'drag', path: [{ x: 0.5, y: 0.5 }], ms: 1500 },
  { do: 'wait', ms: 1600 },
]
