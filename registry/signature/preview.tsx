import type { ComponentProps } from 'react'
import { Signature } from './Signature'
import './Signature.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Signature>) {
  return <Signature {...props} />
}
