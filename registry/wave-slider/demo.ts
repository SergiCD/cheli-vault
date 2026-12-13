import type { DemoStep } from '../types'

// Sail across and let go, watch the waves come back, then return.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.4, y: 0.44 } },
  { do: 'drag', path: [{ x: 0.85, y: 0.44 }], ms: 420 },
  { do: 'wait', ms: 1500 },
  { do: 'drag', path: [{ x: 0.3, y: 0.44 }], ms: 420 },
  { do: 'wait', ms: 1600 },
]
