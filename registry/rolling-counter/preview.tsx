import type { ComponentProps } from 'react'
import { Counter } from './Counter'
import './Counter.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Counter>) {
  return <Counter {...props} />
}
