import type { DemoStep } from '../types'

// Give the house less, watch the rest share it, then save more.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.split-edge:nth-of-type(5)' } },
  { do: 'drag', path: [{ target: '.split-edge:nth-of-type(5)' }, { x: 0.3, y: 0.4 }], ms: 700 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { target: '.split-edge:nth-of-type(7)' } },
  { do: 'drag', path: [{ target: '.split-edge:nth-of-type(7)' }, { x: 0.62, y: 0.4 }], ms: 700 },
]
