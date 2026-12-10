import type { DemoStep } from '../types'

// Turn the card slowly through the light, then let it settle back.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.25, y: 0.25 } },
  { do: 'move', to: { x: 0.8, y: 0.3 }, ms: 1100 },
  { do: 'move', to: { x: 0.7, y: 0.8 }, ms: 1100 },
  { do: 'move', to: { x: 0.25, y: 0.7 }, ms: 1100 },
  { do: 'move', to: { x: 0.5, y: 1.25 }, ms: 700 },
]
