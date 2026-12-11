import type { ComponentProps } from 'react'
import { ThermalGrid } from './ThermalGrid'
import './ThermalGrid.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof ThermalGrid>) {
  return (
    <div className="thermal-frame">
      <ThermalGrid {...props} />
    </div>
  )
}
