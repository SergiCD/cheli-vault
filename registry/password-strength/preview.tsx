import type { ComponentProps } from 'react'
import { PasswordStrength } from './PasswordStrength'
import './PasswordStrength.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof PasswordStrength>) {
  return <PasswordStrength {...props} />
}
