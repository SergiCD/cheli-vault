import type { ComponentProps } from 'react'
import { LikeCounter } from './LikeCounter'
import './LikeCounter.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof LikeCounter>) {
  return <LikeCounter key={`${props.count}-${props.max}`} {...props} />
}
