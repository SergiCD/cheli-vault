import type { ComponentProps } from 'react'
import { OneTimeCode } from './OneTimeCode'
import './OneTimeCode.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof OneTimeCode>) {
  const length = props.length ?? 4
  // the code follows the length, so the hint is always right
  const code = '246813'.slice(0, length)
  return (
    <div className="otp-preview">
      <OneTimeCode key={length} {...props} code={code} />
      <p className="otp-hint">
        Prueba con <b>{code}</b>
      </p>
    </div>
  )
}
