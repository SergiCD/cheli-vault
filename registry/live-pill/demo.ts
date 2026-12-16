import type { DemoStep } from '../types'

// Open the call, hang up, then start a timer and open it.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.live-small[data-on]' } },
  { do: 'wait', ms: 1300 },
  { do: 'click', at: { target: '.live-button[data-tone="red"]' } },
  { do: 'wait', ms: 2400 },
  { do: 'click', at: { target: '.live-start button' } },
  { do: 'wait', ms: 1200 },
  { do: 'click', at: { target: '.live-small[data-on]' } },
  { do: 'wait', ms: 1200 },
]
