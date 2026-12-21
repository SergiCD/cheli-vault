import type { ComponentProps } from 'react'
import { GhostSuggestion } from './GhostSuggestion'
import './GhostSuggestion.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof GhostSuggestion>) {
  return <GhostSuggestion {...props} />
}
