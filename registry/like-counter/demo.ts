import type { DemoStep } from '../types'

// Fill the heart in five quick presses, let it count and beat, then hold it to take them back.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.like-heart' } },
  { do: 'click' },
  { do: 'click' },
  { do: 'click' },
  { do: 'click' },
  { do: 'wait', ms: 3000 },
  { do: 'drag', path: [{ target: '.like-heart' }], ms: 800 },
  { do: 'wait', ms: 1800 },
]
