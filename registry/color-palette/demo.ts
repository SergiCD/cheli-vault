import type { DemoStep } from '../types'

// Ask for two palettes, lock a colour, ask again and copy one.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.palette-shuffle' } },
  { do: 'wait', ms: 1100 },
  { do: 'click', at: { target: '.palette-shuffle' } },
  { do: 'wait', ms: 1100 },
  { do: 'move', to: { target: '.palette-swatch:nth-child(2) .palette-copy' } },
  { do: 'wait', ms: 300 },
  { do: 'click', at: { target: '.palette-swatch:nth-child(2) .palette-lock' } },
  { do: 'wait', ms: 500 },
  { do: 'click', at: { target: '.palette-shuffle' } },
  { do: 'wait', ms: 1100 },
  { do: 'click', at: { target: '.palette-swatch:nth-child(4) .palette-copy' } },
]
