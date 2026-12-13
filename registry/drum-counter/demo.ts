import type { DemoStep } from '../types'

// Press plus until the tens carry, then roll the tens with a finger.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.drums-key[data-sign=plus]' } },
  { do: 'click' },
  { do: 'click' },
  { do: 'click' },
  { do: 'click' },
  { do: 'wait', ms: 600 },
  { do: 'move', to: { x: 0.5, y: 0.5 } },
  { do: 'drag', path: [{ x: 0.5, y: -0.9 }], ms: 700 },
  { do: 'wait', ms: 900 },
]
