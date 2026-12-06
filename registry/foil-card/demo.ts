import type { DemoStep } from '../types'

// Sweep the light across the card, corner to corner, then let it rest.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.2, y: 0.2 } },
  { do: 'move', to: { x: 0.85, y: 0.35 }, ms: 900 },
  { do: 'move', to: { x: 0.75, y: 0.85 }, ms: 900 },
  { do: 'move', to: { x: 0.2, y: 0.7 }, ms: 900 },
  { do: 'move', to: { x: 0.5, y: 1.25 }, ms: 700 },
]
