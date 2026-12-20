import type { DemoStep } from '../types'

// Two pins at a time: a word, the eye opened to check it, then the rest.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.pw-input' } },
  { do: 'type', text: 'cielo', ms: 110 },
  { do: 'click', at: { target: '.pw-eye' } },
  { do: 'wait', ms: 300 },
  { do: 'type', text: '2026', ms: 160 },
  { do: 'wait', ms: 300 },
  { do: 'type', text: '-Mar', ms: 180 },
  { do: 'wait', ms: 1600 },
]
