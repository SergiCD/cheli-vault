import type { DemoStep } from '../types'

// Press the top print, then take the next one and throw it to the side.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.pile-print[data-top]' } },
  { do: 'wait', ms: 900 },
  {
    do: 'drag',
    path: [
      { x: 0.35, y: 0.45 },
      { x: 1.05, y: 0.35 },
    ],
    ms: 620,
  },
  { do: 'wait', ms: 1100 },
]
