import type { DemoStep } from '../types'

// Press Revelar and watch the ink soak the sheet.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.gen-button' } },
  { do: 'move', to: { x: 1.2, y: 0.85 } },
  { do: 'wait', ms: 5200 },
]
