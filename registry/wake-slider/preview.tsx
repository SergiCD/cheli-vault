import type { ComponentProps } from 'react'
import { WakeSlider } from './WakeSlider'
import './WakeSlider.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof WakeSlider>) {
  return <WakeSlider {...props} />
}
