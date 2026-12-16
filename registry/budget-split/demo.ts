import type { DemoStep } from '../types'

// Give the house less, watch the rest share it, then save more.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: ".split-edge[data-edge='0']" } },
  { do: 'drag', path: [{ target: ".split-edge[data-edge='0']" }, { x: 0.3, y: 0.4 }], ms: 700 },
  { do: 'wait', ms: 700 },
  { do: 'move', to: { target: ".split-edge[data-edge='2']" } },
  { do: 'drag', path: [{ target: ".split-edge[data-edge='2']" }, { x: 0.62, y: 0.4 }], ms: 700 },
]
