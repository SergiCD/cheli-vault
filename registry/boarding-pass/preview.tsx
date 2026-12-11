import type { ComponentProps } from 'react'
import { BoardingPass } from './BoardingPass'
import './BoardingPass.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof BoardingPass>) {
  return <BoardingPass {...props} />
}
