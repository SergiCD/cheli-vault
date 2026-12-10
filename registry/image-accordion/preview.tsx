import type { ComponentProps } from 'react'
import { ImageAccordion } from './ImageAccordion'
import './ImageAccordion.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof ImageAccordion>) {
  return <ImageAccordion {...props} />
}
