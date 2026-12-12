import type { ComponentProps } from 'react'
import { MagneticGrid } from './MagneticGrid'
import './MagneticGrid.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof MagneticGrid>) {
  return <MagneticGrid {...props} />
}
