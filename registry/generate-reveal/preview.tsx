import type { ComponentProps } from 'react'
import { GenerateReveal } from './GenerateReveal'
import './GenerateReveal.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof GenerateReveal>) {
  return <GenerateReveal {...props} />
}
