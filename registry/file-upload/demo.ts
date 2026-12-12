import type { DemoStep } from '../types'

// Carry one print up to the folder, let the other two follow, then empty it.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.22, y: 0.86 } },
  {
    do: 'drag',
    path: [
      { x: 0.3, y: 0.6 },
      { x: 0.5, y: 0.36 },
    ],
    ms: 1100,
  },
  { do: 'wait', ms: 500 },
  { do: 'move', to: { x: 0.5, y: 0.86 } },
  { do: 'drag', path: [{ x: 0.5, y: 0.36 }], ms: 800 },
  { do: 'move', to: { x: 0.78, y: 0.86 } },
  { do: 'drag', path: [{ x: 0.52, y: 0.36 }], ms: 800 },
  { do: 'wait', ms: 3400 },
  { do: 'click', at: { target: '.drop-empty' } },
  { do: 'wait', ms: 1400 },
]
