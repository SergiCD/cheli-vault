import type { DemoStep } from '../types'

// Open them one after another, then close the last and let the pile settle.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.pile-pill:nth-child(3) button' } },
  { do: 'wait', ms: 1200 },
  { do: 'click', at: { target: '.pile-pill:nth-child(2) button' } },
  { do: 'wait', ms: 1200 },
  { do: 'click', at: { target: '.pile-pill:nth-child(4) button' } },
  { do: 'wait', ms: 1300 },
  { do: 'click', at: { target: '.pile-pill:nth-child(4) button' } },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: { target: '.pile-pill:nth-child(1) button' } },
  { do: 'wait', ms: 900 },
]
