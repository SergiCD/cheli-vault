import type { DemoStep } from '../types'

// Send a toast, open the stack, throw the front one away, and leave.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.toasts-add' } },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.35, y: 0.7 }, ms: 600 },
  { do: 'wait', ms: 900 },
  {
    do: 'drag',
    path: [
      { x: 0.55, y: 0.7 },
      { x: 0.95, y: 0.71 },
    ],
    ms: 260,
  },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { x: 0.5, y: 1.2 }, ms: 500 },
]
