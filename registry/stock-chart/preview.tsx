import type { ComponentProps } from 'react'
import { StockChart, type StockRange } from './StockChart'
import './StockChart.css'

const TODAY = 184.32

/** An invented price from `start` to today: the same one on every visit. */
function walk(seed: number, count: number, start: number, rough: number) {
  let roll = seed
  const random = () => {
    roll = (roll * 16807) % 2147483647
    return roll / 2147483647 - 0.5
  }
  let at = 0
  const steps = Array.from({ length: count }, (_, i) => (i ? (at += random()) : 0))
  return steps.map((step, i) => {
    const t = i / (count - 1)
    return start + (TODAY - start) * t + (step - at * t) * rough
  })
}

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
const MONTHS = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')

const RANGES: readonly StockRange[] = [
  {
    name: 'Día',
    span: 'hoy',
    values: walk(4127, 54, 181.9, 0.75),
    when: (at) => {
      const minutes = 9 * 60 + Math.round((at * 510) / 10) * 10
      return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
    },
  },
  {
    name: 'Semana',
    span: 'esta semana',
    values: walk(90210, 45, 191.4, 2.1),
    when: (at) => DAYS[Math.min(4, Math.floor(at * 5))],
  },
  {
    name: 'Mes',
    span: 'este mes',
    values: walk(777, 31, 172.6, 4.2),
    when: (at) => `${1 + Math.round(at * 29)} de noviembre`,
  },
  {
    name: 'Año',
    span: 'este año',
    values: walk(31337, 52, 121.5, 8.5),
    when: (at) => `${MONTHS[Math.min(11, Math.floor(at * 12))]} 2026`,
  },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof StockChart>>) {
  return <StockChart ranges={RANGES} {...props} />
}
