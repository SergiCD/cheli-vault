import { type ComponentProps, useState } from 'react'
import { ScrambleText } from './ScrambleText'
import './ScrambleText.css'

// The vault row from the portfolio: hover or focus opens the padlock and
// cracks the name again.
export default function Preview(props: Partial<ComponentProps<typeof ScrambleText>>) {
  const [opens, setOpens] = useState(0)
  const open = () => setOpens((value) => value + 1)

  return (
    <button type="button" className="vault-tag" onPointerEnter={open} onFocus={open} onClick={open}>
      <svg className="vault-lock" viewBox="0 0 32 40" aria-hidden="true">
        <path className="vault-shackle" d="M9 18v-7a7 7 0 0 1 14 0v7" />
        <rect x="4" y="18" width="24" height="18" rx="3" />
        <circle cx="16" cy="26" r="2.4" />
        <path d="M16 28v3.5" />
      </svg>
      <ScrambleText key={opens} startDelay={0} {...props} text={props.text || 'Cheli Vault'} />
    </button>
  )
}
