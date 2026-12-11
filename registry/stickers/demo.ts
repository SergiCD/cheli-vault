import type { DemoStep } from '../types'

// Hover the middle sticker to lift its corner, drag it slowly, then fling the
// computer.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.stk-sergi' } },
  { do: 'wait', ms: 700 },
  { do: 'drag', path: [{ x: 0.5, y: 0.85 }], ms: 900 },
  { do: 'wait', ms: 500 },
  { do: 'move', to: { target: '.stk-computer' } },
  { do: 'drag', path: [{ x: 0.3, y: 0.45 }], ms: 220 },
  { do: 'wait', ms: 900 },
]
