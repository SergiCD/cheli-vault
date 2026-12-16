import type { ComponentProps } from 'react'
import { type Expense, ExpenseRing } from './ExpenseRing'
import './ExpenseRing.css'

// a month of an invented household
const EXPENSES: readonly Expense[] = [
  { name: 'Casa', amount: 860 },
  { name: 'Comida', amount: 412 },
  { name: 'Transporte', amount: 138 },
  { name: 'Ocio', amount: 236 },
  { name: 'Otros', amount: 97 },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof ExpenseRing>>) {
  return <ExpenseRing expenses={EXPENSES} {...props} />
}
