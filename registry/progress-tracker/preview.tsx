import type { ComponentProps } from 'react'
import { ProgressTracker } from './ProgressTracker'
import './ProgressTracker.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof ProgressTracker>) {
  return <ProgressTracker {...props} />
}
