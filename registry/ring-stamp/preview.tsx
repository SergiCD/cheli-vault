import type { ComponentProps } from 'react'
import { RingStamp } from './RingStamp'
import './RingStamp.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof RingStamp>) {
  return <RingStamp {...props} />
}
