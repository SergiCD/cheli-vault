import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * One-time code: a row of boxes for a code sent by SMS or email. Digits pop
 * into small wells pressed into the surface and a caret blinks in the next
 * one. The caret is a single bar that hops from well to well as you type,
 * ducking as it leaves and stretching as it lands; under the mouse, before you
 * click, it already waits faintly in the next well. When the row is full a light
 * sweeps across while it checks; a right code folds the boxes into the middle
 * and they melt into a small "Verificado" pill, which then lets go again; a
 * wrong one shakes and wipes itself from the end.
 * One real input sits under the boxes, so paste, SMS autofill and the phone's
 * number pad all work.
 */

type Phase = 'typing' | 'checking' | 'right' | 'wrong'

interface OneTimeCodeProps {
  /** How many digits the code has. */
  length?: number
  /** The code that counts as right. */
  code?: string
  /** Corner radius of each box, in pixels. */
  corner?: number
  /** Called with the code once it is accepted. */
  onAccept?: (code: string) => void
  className?: string
}

const CHECK_MS = 700
const WIPE_MS = 70
/** How long the "Verificado" pill stays before the boxes come back. */
const VERIFIED_MS = 2200

export function OneTimeCode({ length = 4, code = '2468', corner = 14, onAccept, className }: OneTimeCodeProps) {
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [phase, setPhase] = useState<Phase>('typing')
  const [focused, setFocused] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms))
  }

  const reset = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setValue('')
    setPhase('typing')
    input.current?.focus()
  }

  const check = (full: string) => {
    setPhase('checking')
    later(CHECK_MS, () => {
      if (full === code.slice(0, length)) {
        setPhase('right')
        onAccept?.(full)
        later(VERIFIED_MS, () => {
          setValue('')
          setPhase('typing')
        })
        return
      }
      setPhase('wrong')
      // after the shake, wipe the digits from the last to the first
      for (let i = 1; i <= length; i++) later(420 + i * WIPE_MS, () => setValue(full.slice(0, length - i)))
      later(420 + length * WIPE_MS + 80, () => setPhase('typing'))
    })
  }

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (phase !== 'typing') return
    const next = event.target.value.replace(/\D/g, '').slice(0, length)
    setValue(next)
    if (next.length === length) check(next)
  }

  const slots = Array.from({ length }, (_, i) => value[i] ?? '')
  const next = phase === 'typing' ? Math.min(value.length, length - 1) : -1
  const active = focused ? next : -1

  return (
    <div
      className={['otp', className].filter(Boolean).join(' ')}
      data-phase={phase}
      data-focused={focused || undefined}
      style={{ '--corner': `${corner}px`, '--count': length } as CSSProperties}
      onClick={() => (phase === 'right' ? reset() : input.current?.focus())}
    >
      <input
        ref={input}
        className="otp-input"
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        readOnly={phase !== 'typing'}
        aria-label={`Código de ${length} dígitos`}
        aria-invalid={phase === 'wrong' || undefined}
      />
      <div className="otp-row" aria-hidden="true">
        {slots.map((digit, i) => (
          <span
            key={i}
            className="otp-box"
            data-filled={digit !== '' || undefined}
            data-active={i === active || undefined}
            data-next={i === next || undefined}
            style={{ '--i': i, '--from-mid': i - (length - 1) / 2 } as CSSProperties}
          >
            {digit !== '' && (
              // keyed by value so a new digit plays its entrance again
              <span key={`${i}-${digit}`} className="otp-digit">
                {digit}
              </span>
            )}
          </span>
        ))}
        {next >= 0 && slots[next] === '' && (
          <span className="otp-caret" style={{ '--at': next } as CSSProperties}>
            {/* keyed by the well, so every hop plays the landing again */}
            <span key={next} className="otp-caret-bar" />
          </span>
        )}
      </div>
      <span className="otp-pill" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        Verificado
      </span>
      <p className="otp-status" role="status">
        {phase === 'checking' && 'Comprobando…'}
        {phase === 'right' && 'Código verificado'}
        {phase === 'wrong' && 'Ese código no es'}
      </p>
    </div>
  )
}
