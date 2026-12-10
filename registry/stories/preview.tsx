import type { ComponentProps } from 'react'
import { Stories } from './Stories'
import './Stories.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Stories>) {
  return <Stories {...props} />
}
