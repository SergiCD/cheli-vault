import type { ComponentProps } from 'react'
import { WobbleLens } from './WobbleLens'
import './WobbleLens.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof WobbleLens>) {
  return <WobbleLens {...props} />
}
