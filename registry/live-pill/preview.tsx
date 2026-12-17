import type { ComponentProps } from 'react'
import { LivePill } from './LivePill'
import './LivePill.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof LivePill>>) {
  return <LivePill {...props} />
}
