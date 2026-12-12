import type { ComponentProps } from 'react'
import { HoldButton } from './HoldButton'
import './HoldButton.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof HoldButton>) {
  return <HoldButton {...props} />
}
