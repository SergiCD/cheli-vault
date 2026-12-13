import type { ComponentProps } from 'react'
import { EdgeLight } from './EdgeLight'
import './EdgeLight.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof EdgeLight>) {
  return <EdgeLight {...props} />
}
