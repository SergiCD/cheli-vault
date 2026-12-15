import type { DemoStep } from '../types'

// Let go too soon and watch it roll back, then take it to the end.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.roll button' } },
  { do: 'drag', path: [{ x: 0.5, y: 0.5 }], ms: 700 },
  { do: 'wait', ms: 1500 },
  { do: 'move', to: { target: '.roll button' } },
  { do: 'drag', path: [{ x: 0.95, y: 0.5 }], ms: 900 },
  { do: 'wait', ms: 1800 },
]
