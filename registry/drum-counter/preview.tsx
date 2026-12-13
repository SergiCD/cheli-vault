import type { ComponentProps } from 'react'
import { DrumCounter } from './DrumCounter'
import './DrumCounter.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof DrumCounter>) {
  return <DrumCounter {...props} />
}
