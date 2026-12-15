import type { DemoStep } from '../types'

// Play, grow the cover, change song twice and make it small again.
export const demo: readonly DemoStep[] = [
  { do: 'click', at: { target: '.song-keys button:nth-child(2)' } },
  { do: 'wait', ms: 700 },
  { do: 'click', at: { target: '.song-cover' } },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: { target: '.song-keys button:nth-child(3)' } },
  { do: 'wait', ms: 1500 },
  { do: 'click', at: { target: '.song-keys button:nth-child(3)' } },
  { do: 'wait', ms: 1500 },
  { do: 'click', at: { target: '.song-cover' } },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.song-keys button:nth-child(2)' } },
]
