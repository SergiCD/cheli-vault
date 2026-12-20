import type { DemoStep } from '../types'

// Typing calls up a ghost and fills the drum; a tap on the next row rolls the
// drum to it, and the Tab key inks it in.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.ghost-input' } },
  { do: 'type', text: 'sa', ms: 180 },
  { do: 'wait', ms: 700 },
  { do: 'click', at: { target: '.ghost-row:nth-child(2)' } },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.ghost-key-tab' } },
  { do: 'wait', ms: 1400 },
]
