import type { DemoStep } from '../types'

// Press the front card twice: each goes to the back as the next steps forward.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.csw-card[data-front]' } },
  { do: 'wait', ms: 700 },
  { do: 'click', at: { target: '.csw-card[data-front]' } },
  { do: 'wait', ms: 700 },
]
