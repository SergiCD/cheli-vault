import type { ComponentProps } from 'react'
import { CardSwap } from './CardSwap'
import './CardSwap.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof CardSwap>) {
  return <CardSwap {...props} />
}
