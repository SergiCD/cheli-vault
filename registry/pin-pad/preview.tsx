import type { ComponentProps } from 'react'
import { PinPad } from './PinPad'
import './PinPad.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof PinPad>) {
  const pin = props.pin || '2580'
  return (
    <div>
      <PinPad key={pin} {...props} pin={pin} />
      <p className="pin-hint">
        El PIN es <b>{pin}</b>
      </p>
    </div>
  )
}
