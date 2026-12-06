import type { DemoStep } from '../types'

// Press plus three times, then minus once: the digits roll and carry.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.rct-btn:last-of-type' } },
  { do: 'click' },
  { do: 'click' },
  { do: 'wait', ms: 400 },
  { do: 'click', at: { target: '.rct-btn:first-of-type' } },
]
