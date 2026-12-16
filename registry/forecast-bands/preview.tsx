import type { ComponentProps } from 'react'
import { ForecastBands, type Month } from './ForecastBands'
import './ForecastBands.css'

const NAMES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')

/** One month for each value, from `first` (0 is January 2026). */
const months = (first: number, values: readonly number[]): Month[] =>
  values.map((value, i) => {
    const at = first + i
    const name = NAMES[at % 12]
    return { name: `${name} de ${2026 + Math.floor(at / 12)}`, short: name.slice(0, 3), value }
  })

// an invented studio: a year of income, and the guess for the next nine months
const PAST = months(0, [3120, 3380, 3260, 3710, 3940, 3690, 3420, 3010, 3880, 4170, 4320, 4560])
const AHEAD = months(12, [4380, 4490, 4650, 4720, 4910, 5020, 4840, 4600, 5180])

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof ForecastBands>>) {
  return <ForecastBands past={PAST} ahead={AHEAD} {...props} />
}
