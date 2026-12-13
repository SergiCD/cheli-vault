import type { DemoStep } from '../types'

// Press for the next card, then drag the line along and let it go.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.loop-card[data-front]' } },
  { do: 'wait', ms: 800 },
  { do: 'drag', path: [{ x: -0.35, y: 0.55 }], ms: 900 },
  { do: 'wait', ms: 1000 },
]
