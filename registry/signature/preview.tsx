import type { ComponentProps } from 'react'
import { InkSignature } from './InkSignature'
import './InkSignature.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof InkSignature>) {
  return <InkSignature {...props} />
}
