import type { DemoStep } from '../types'

// Sign a quick loop-and-flourish, let the pad fold into its Firmado pill,
// then press the pill to sign again.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.18, y: 0.6 } },
  {
    do: 'drag',
    path: [
      { x: 0.26, y: 0.32 },
      { x: 0.32, y: 0.62 },
      { x: 0.4, y: 0.4 },
      { x: 0.46, y: 0.6 },
      { x: 0.55, y: 0.36 },
      { x: 0.6, y: 0.62 },
      { x: 0.7, y: 0.44 },
      { x: 0.82, y: 0.5 },
    ],
    ms: 1300,
  },
  { do: 'wait', ms: 2200 },
  { do: 'click', at: { target: '.sig-pill' } },
]
