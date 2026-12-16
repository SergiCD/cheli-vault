import type { ComponentProps } from 'react'
import { type BudgetPart, BudgetSplit } from './BudgetSplit'
import './BudgetSplit.css'

// an invented month: the share of each part, in %
const PARTS: readonly BudgetPart[] = [
  { name: 'Casa', share: 40 },
  { name: 'Comida', share: 22 },
  { name: 'Ocio', share: 13 },
  { name: 'Ahorro', share: 25 },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof BudgetSplit>>) {
  return <BudgetSplit parts={PARTS} {...props} />
}
