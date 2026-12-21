import type { ComponentProps } from 'react'
import { TagInput } from './TagInput'
import './TagInput.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof TagInput>) {
  return <TagInput key={props.max} {...props} />
}
