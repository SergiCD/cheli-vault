import type { DemoStep } from '../types'

// Sweep the heat across the grid, then press to make it spread.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { x: 0.15, y: 0.5 }, ms: 500 },
  { do: 'move', to: { x: 0.85, y: 0.4 }, ms: 1800 },
  { do: 'move', to: { x: 0.5, y: 0.55 }, ms: 900 },
  { do: 'drag', path: [{ x: 0.52, y: 0.5 }], ms: 1200 },
  { do: 'wait', ms: 600 },
]
