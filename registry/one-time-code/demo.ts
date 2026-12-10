import type { DemoStep } from '../types'

// A wrong code first, then the right one (the preview's code for 4 digits).
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { x: 0.5, y: 0.3 } },
  { do: 'type', text: '1357', ms: 220 },
  { do: 'wait', ms: 1900 },
  { do: 'type', text: '2468', ms: 220 },
  { do: 'wait', ms: 1800 },
]
