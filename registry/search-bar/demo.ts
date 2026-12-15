import type { DemoStep } from '../types'

// Open it, write, look at the second result and close it.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.find-open' } },
  { do: 'wait', ms: 900 },
  { do: 'type', text: 'lisboa', ms: 150 },
  { do: 'wait', ms: 400 },
  { do: 'move', to: { target: '.find-list [role=option]:last-child' } },
  { do: 'wait', ms: 600 },
  { do: 'click', at: { target: '.find-close' } },
  { do: 'wait', ms: 900 },
]
