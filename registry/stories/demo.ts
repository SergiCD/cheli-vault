import type { DemoStep } from '../types'

// Skip forward twice, go back once, then hold to pause.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { x: 0.8, y: 0.5 } },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: { x: 0.8, y: 0.5 } },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: { x: 0.15, y: 0.5 } },
  { do: 'wait', ms: 900 },
  {
    do: 'drag',
    path: [
      { x: 0.5, y: 0.5 },
      { x: 0.52, y: 0.52 },
    ],
    ms: 1600,
  },
  { do: 'wait', ms: 800 },
]
