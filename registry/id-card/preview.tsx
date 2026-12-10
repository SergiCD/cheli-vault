import type { ComponentProps } from 'react'
import { IdCard } from './IdCard'
import './IdCard.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof IdCard>) {
  return <IdCard {...props} />
}
