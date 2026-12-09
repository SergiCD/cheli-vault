import type { DemoStep } from '../types'

// Sweep the sheen across the card, then flip it to the pass and back.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.15, y: 0.25 } },
  { do: 'move', to: { x: 0.85, y: 0.55 }, ms: 1000 },
  { do: 'move', to: { x: 0.4, y: 0.6 }, ms: 700 },
  { do: 'click', at: { target: '.idc-turn' } },
  { do: 'wait', ms: 1400 },
  { do: 'click' },
  { do: 'wait', ms: 1200 },
]
