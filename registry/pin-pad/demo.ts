import type { DemoStep } from '../types'

// A wrong try, then 2-5-8-0 straight down the middle column.
const key = (n: number) => ({ target: `.pin-key:nth-child(${n})` })

export const demo: readonly DemoStep[] = [
  { do: 'click', at: key(1) },
  { do: 'click', at: key(5) },
  { do: 'click', at: key(9) },
  { do: 'click', at: key(11) },
  { do: 'wait', ms: 1000 },
  { do: 'click', at: key(2) },
  { do: 'click', at: key(5) },
  { do: 'click', at: key(8) },
  { do: 'click', at: key(11) },
  { do: 'wait', ms: 1600 },
]
