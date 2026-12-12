import type { ComponentProps, CSSProperties } from 'react'
import { WheelPicker } from './WheelPicker'
import './WheelPicker.css'

const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

type Settings = Omit<ComponentProps<typeof WheelPicker>, 'items' | 'label'>

// A time picker: two drums under one shared band. The settings panel's
// props go to both.
export default function Preview(props: Settings) {
  return (
    <div className="wheel-time" style={{ '--rows': props.rows ?? 5 } as CSSProperties}>
      <WheelPicker {...props} key={`h${props.rows}`} items={HOURS} defaultIndex={9} label="Hora" band={false} />
      <span className="wheel-colon" aria-hidden="true">
        :
      </span>
      <WheelPicker {...props} key={`m${props.rows}`} items={MINUTES} defaultIndex={8} label="Minutos" band={false} />
    </div>
  )
}
