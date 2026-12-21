import type { DemoStep } from '../types'

// Hold the microphone to record a few seconds, let go, then send the note.
export const demo: readonly DemoStep[] = [
  { do: 'move', to: { target: '.voice-mic' } },
  { do: 'wait', ms: 500 },
  {
    do: 'drag',
    path: [{ target: '.voice-mic' }, { target: '.voice-mic' }],
    ms: 2600,
  },
  { do: 'wait', ms: 900 },
  { do: 'click', at: { target: '.voice-send' } },
  { do: 'wait', ms: 900 },
]
