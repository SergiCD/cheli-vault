import type { ComponentProps } from 'react'
import { type Bar, BarChart } from './BarChart'
import './BarChart.css'

const MONTHS = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
// an invented shop: slow winter, a summer peak and the Christmas rush
const SALES = [2840, 3120, 4180, 3760, 4420, 5310, 6280, 5640, 4210, 4630, 5870, 7460]

const BARS: readonly Bar[] = MONTHS.map((name, i) => ({ name, short: name[0].toUpperCase(), value: SALES[i] }))

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof BarChart>>) {
  return <BarChart bars={BARS} {...props} />
}
