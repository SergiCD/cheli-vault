import type { ComponentProps } from 'react'
import { Heatwave } from './Heatwave'
import './Heatwave.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Heatwave>) {
  return (
    <div className="heatwave-frame">
      <Heatwave {...props} />
      <span className="heatwave-hint">Pulsa para soltar una onda</span>
    </div>
  )
}
