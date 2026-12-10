import type { ComponentProps } from 'react'
import { HoloCard } from './HoloCard'
import './HoloCard.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof HoloCard>) {
  return <HoloCard {...props} />
}
