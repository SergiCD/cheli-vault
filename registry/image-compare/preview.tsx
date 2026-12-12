import type { ComponentProps } from 'react'
import { Compare } from './Compare'
import './Compare.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof Compare>) {
  return <Compare tags={['Píxeles', 'Cuadro']} {...props} />
}
