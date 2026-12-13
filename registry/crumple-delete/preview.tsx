import type { ComponentProps } from 'react'
import { CrumpleDelete } from './CrumpleDelete'
import './CrumpleDelete.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof CrumpleDelete>) {
  return <CrumpleDelete {...props} />
}
