import type { ComponentProps } from 'react'
import { FoilCard } from './FoilCard'
import './FoilCard.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof FoilCard>) {
  return <FoilCard {...props} />
}
