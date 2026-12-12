import type { DemoStep } from '../types'

// Step by step to the door, then one long pull back to the start.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: 'li:nth-child(2) button' } },
  { do: 'wait', ms: 1100 },
  { do: 'click', at: { target: 'li:nth-child(3) button' } },
  { do: 'wait', ms: 1100 },
  { do: 'click', at: { target: 'li:nth-child(4) button' } },
  { do: 'wait', ms: 1800 },
  { do: 'click', at: { target: 'li:nth-child(1) button' } },
  { do: 'wait', ms: 1200 },
]
