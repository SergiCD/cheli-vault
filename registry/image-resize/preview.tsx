import type { ComponentProps } from 'react'
import { ImageResize } from './ImageResize'
import './ImageResize.css'

// The settings panel on the detail page passes the props it is tuning; a new
// starting format starts it afresh.
export default function Preview(props: ComponentProps<typeof ImageResize>) {
  return <ImageResize key={props.defaultRatio} {...props} />
}
