import type { DemoStep } from '../types'

// Tug the stub and let it spring back, then pull until it tears, then mend it.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.bp-stub' }, ms: 600 },
  { do: 'drag', path: [{ x: 0.98, y: 0.42 }], ms: 600 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { target: '.bp-stub' }, ms: 300 },
  {
    do: 'drag',
    path: [
      { x: 1.02, y: 0.42 },
      { x: 1.2, y: 0.55 },
    ],
    ms: 1000,
  },
  { do: 'wait', ms: 1400 },
  { do: 'click', at: { target: '.bp-mend' } },
  { do: 'wait', ms: 900 },
]
