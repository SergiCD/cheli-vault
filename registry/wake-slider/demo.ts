import type { DemoStep } from '../types'

// A fast drag raises a wake behind the thumb; a slow one barely does.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.45, y: 0.5 } },
  { do: 'drag', path: [{ x: 0.92, y: 0.5 }], ms: 350 },
  { do: 'wait', ms: 400 },
  { do: 'drag', path: [{ x: 0.2, y: 0.5 }], ms: 1400 },
]
