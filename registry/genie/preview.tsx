import type { ComponentProps } from 'react'
import { Genie } from './Genie'
import './Genie.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Genie>) {
  return <Genie {...props} />
}
