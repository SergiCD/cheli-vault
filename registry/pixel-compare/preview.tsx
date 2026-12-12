import type { ComponentProps } from 'react'
import { PixelCompare } from './PixelCompare'
import './PixelCompare.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof PixelCompare>) {
  return <PixelCompare {...props} />
}
