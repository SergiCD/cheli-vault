import type { ComponentProps } from 'react'
import { ColorPalette } from './ColorPalette'
import './ColorPalette.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof ColorPalette>>) {
  return <ColorPalette {...props} />
}
