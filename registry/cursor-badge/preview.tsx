import type { ComponentProps } from 'react'
import { CursorBadge } from './CursorBadge'
import './CursorBadge.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof CursorBadge>) {
  return <CursorBadge {...props} />
}
