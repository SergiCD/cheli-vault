import type { DemoStep } from '../types'

// A new tag, one you already have (it melts into its twin), then a pop.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.tag-input' } },
  { do: 'type', text: 'Tipografía', ms: 90 },
  { do: 'type', text: ',', ms: 90 },
  { do: 'wait', ms: 700 },
  { do: 'type', text: 'react,', ms: 110 },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.tag-chip:nth-child(2) .tag-x' } },
  { do: 'wait', ms: 900 },
]
