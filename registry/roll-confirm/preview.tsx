import type { ComponentProps } from 'react'
import { RollConfirm } from './RollConfirm'
import './RollConfirm.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof RollConfirm>) {
  return <RollConfirm {...props} />
}
