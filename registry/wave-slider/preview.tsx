import type { ComponentProps } from 'react'
import { WaveSlider } from './WaveSlider'
import './WaveSlider.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof WaveSlider>) {
  return <WaveSlider {...props} />
}
