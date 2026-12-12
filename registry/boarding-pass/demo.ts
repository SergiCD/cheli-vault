import type { DemoStep } from '../types'

// Tug the stub until it is half torn and let go, pull the rest off, swing it
// about, drop it, and print a new one.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.bp-seat' }, ms: 600 },
  { do: 'drag', path: [{ x: 1.02, y: 0.3 }], ms: 800 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { target: '.bp-seat' }, ms: 400 },
  {
    do: 'drag',
    path: [
      { x: 1.08, y: 0.32 },
      { x: 1.16, y: 0.3 },
      { x: 0.96, y: 0.18 },
    ],
    ms: 2000,
  },
  { do: 'wait', ms: 1600 },
  { do: 'click', at: { target: '.bp-again' } },
  { do: 'wait', ms: 900 },
]
