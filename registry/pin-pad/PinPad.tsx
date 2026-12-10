import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * PIN pad: a phone-style keypad with a padlock and a row of dots above it.
 * Each key sinks under the finger with a ripple from where it was pressed,
 * and a dot fills with a little spring. A right PIN opens the padlock and
 * turns the dots green; a wrong one shakes the dots and empties them.
 * Works with a mouse, a finger and the keyboard (digits and Backspace).
 */

type Phase = 'typing' | 'right' | 'wrong'

interface PinPadProps {
  /** The PIN that opens the lock. Its length sets how many dots there are. */
  pin?: string
  /** Show the letters under the digits, like a phone. */
  letters?: boolean
  /** Called with the PIN once it is accepted. */
  onUnlock?: (pin: string) => void
  className?: string
}

const KEYS = [
  ['1', ''],
  ['2', 'ABC'],
  ['3', 'DEF'],
  ['4', 'GHI'],
  ['5', 'JKL'],
  ['6', 'MNO'],
  ['7', 'PQRS'],
  ['8', 'TUV'],
  ['9', 'WXYZ'],
] as const

export function PinPad({ pin = '2580', letters = true, onUnlock, className }: PinPadProps) {
  const [entry, setEntry] = useState('')
  const [phase, setPhase] = useState<Phase>('typing')
  const timers = useRef<number[]>([])
  const length = Math.max(1, pin.length)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms))
  }

  const press = (digit: string) => {
    if (phase !== 'typing' || entry.length >= length) return
    const next = entry + digit
    setEntry(next)
    if (next.length < length) return
    // let the last dot fill before the verdict
    later(220, () => {
      if (next === pin) {
        setPhase('right')
        onUnlock?.(next)
        later(1800, () => {
          setEntry('')
          setPhase('typing')
        })
      } else {
        setPhase('wrong')
        later(650, () => {
          setEntry('')
          setPhase('typing')
        })
      }
    })
  }

  const erase = () => {
    if (phase === 'typing') setEntry((value) => value.slice(0, -1))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault()
      press(event.key)
    } else if (event.key === 'Backspace') {
      event.preventDefault()
      erase()
    }
  }

  // the ripple starts where the key was pressed
  const ripple = (event: React.PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--rx', `${event.clientX - box.left}px`)
    event.currentTarget.style.setProperty('--ry', `${event.clientY - box.top}px`)
  }

  const status =
    phase === 'right' ? 'Desbloqueado' : phase === 'wrong' ? 'PIN incorrecto' : `${entry.length} de ${length} dígitos`

  return (
    <div className={['pin', className].filter(Boolean).join(' ')} data-phase={phase} onKeyDown={onKeyDown}>
      <svg className="pin-lock" viewBox="0 0 32 40" aria-hidden="true">
        <path className="pin-shackle" d="M9 18v-7a7 7 0 0 1 14 0v7" />
        <rect x="4" y="18" width="24" height="18" rx="4" />
        <circle cx="16" cy="27" r="2.2" />
      </svg>
      <p className="pin-title">Introduce tu PIN</p>
      <div className="pin-dots" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className="pin-dot"
            data-on={i < entry.length || undefined}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </div>
      <p className="pin-status" role="status">
        {status}
      </p>
      <div className="pin-keys" role="group" aria-label="Teclado numérico">
        {KEYS.map(([digit, abc]) => (
          <button key={digit} type="button" className="pin-key" onPointerDown={ripple} onClick={() => press(digit)}>
            <span className="pin-digit">{digit}</span>
            {letters && <span className="pin-abc">{abc}</span>}
          </button>
        ))}
        <span />
        <button type="button" className="pin-key" onPointerDown={ripple} onClick={() => press('0')}>
          <span className="pin-digit">0</span>
          {letters && <span className="pin-abc">+</span>}
        </button>
        <button type="button" className="pin-key pin-erase" aria-label="Borrar" onPointerDown={ripple} onClick={erase}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z" />
            <path d="M12 9.5l5 5M17 9.5l-5 5" />
          </svg>
        </button>
      </div>
    </div>
  )
}
