import type { DemoStep } from '../types'

// Typing calls up a ghost; a tap on it inks it in.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.ghost-input' } },
  { do: 'type', text: 'sa', ms: 160 },
  { do: 'wait', ms: 500 },
  { do: 'type', text: 'r', ms: 160 },
  { do: 'wait', ms: 600 },
  { do: 'click', at: { target: '.ghost-key' } },
  { do: 'wait', ms: 1400 },
]
