import type { ComponentProps } from 'react'
import { VoiceInput } from './VoiceInput'
import './VoiceInput.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof VoiceInput>) {
  return <VoiceInput key={String(props.micro)} {...props} />
}
