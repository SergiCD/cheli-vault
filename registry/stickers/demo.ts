import type { DemoStep } from '../types'

// Hover the label to lift its corner, drag it slowly, then fling the star.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.stk-label' } },
  { do: 'wait', ms: 700 },
  { do: 'drag', path: [{ x: 0.5, y: 0.85 }], ms: 900 },
  { do: 'wait', ms: 500 },
  { do: 'move', to: { target: '.stk-star' } },
  { do: 'drag', path: [{ x: 0.3, y: 0.45 }], ms: 220 },
  { do: 'wait', ms: 900 },
]
