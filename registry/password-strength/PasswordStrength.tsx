import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { RULES, check, crackSeconds, crackTime, missing, verdict } from './rules'

/*
 * Password strength: a sign-up card that answers the only question that
 * matters, "how long would it take to guess this?". The time sits large and
 * light under the field and rolls as you type: the letters that change drop
 * in from below, so "4 horas" turns into "3 siglos" one character at a time.
 * Under it, four chips for the rules; each one that is met fills and draws its
 * tick with a small pop. Pointing at the card or typing in it outlines the
 * next rule to meet. Enter on a weak password shakes the time and flashes
 * what is missing. The eye peeks half open under the pointer.
 */

interface PasswordStrengthProps {
  /** How many characters the first rule asks for. */
  min?: number
  label?: string
  onChange?: (password: string) => void
  /** Enter on a password that meets every rule. */
  onSubmit?: (password: string) => void
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A spring from `from` to `to`, sampled every frame of a 60 Hz screen. */
function springPath(from: number, to: number, stiff: number, drag: number): number[] {
  const path: number[] = []
  let at = from
  let speed = 0
  for (let i = 0; i < 240; i++) {
    for (let k = 0; k < 4; k++) {
      speed += ((to - at) * stiff - speed * drag) / 240
      at += speed / 240
    }
    path.push(at)
    if (Math.abs(to - at) < 0.002 && Math.abs(speed) < 0.02) break
  }
  path.push(to)
  return path
}

const play = (el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0) =>
  el?.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'backwards' })

export function PasswordStrength({ min = 8, label = 'Nueva contraseña', onChange, onSubmit }: PasswordStrengthProps) {
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [news, setNews] = useState('')
  const id = useId()

  const value = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const chips = useRef<(HTMLLIElement | null)[]>([])
  const was = useRef({ text: '', met: [false, false, false, false] })

  const met = check(password, min)
  const count = met.filter(Boolean).length
  const safe = count === RULES.length
  const time = crackTime(crackSeconds(password))
  const next = met.indexOf(false)

  // The characters that changed drop in from below, right to left, on a spring.
  useLayoutEffect(() => {
    const before = was.current.text
    was.current.text = time
    if (calm() || !before || before === time || !value.current) return
    const letters = [...value.current.querySelectorAll<HTMLElement>('[data-char]')]
    const rise = springPath(1, 0, 260, 22)
    let order = 0
    for (let i = letters.length - 1; i >= 0; i--) {
      if (before[i] === time[i]) continue
      play(
        letters[i],
        rise.map((p) => ({
          transform: `translateY(${p * 70}%)`,
          opacity: Math.min(1, 1.4 - p),
          filter: `blur(${Math.max(0, p) * 6}px)`,
        })),
        (rise.length / 60) * 1000,
        order++ * 28,
      )
    }
  }, [time])

  // A rule that is met pops its chip; one that is lost sinks it a little.
  const metKey = met.join()
  useLayoutEffect(() => {
    const before = was.current.met
    const now = metKey.split(',').map((v) => v === 'true')
    was.current.met = now
    if (calm()) return
    now.forEach((done, i) => {
      if (done === before[i]) return
      const pop = springPath(done ? 0.88 : 1.05, 1, 420, 15)
      play(
        chips.current[i],
        pop.map((s) => ({ transform: `scale(${s})` })),
        (pop.length / 60) * 1000,
      )
    })
  }, [metKey])

  const type = (text: string) => {
    setPassword(text)
    onChange?.(text)
    setNews(text ? `${verdict(text, min)}. Se descifra en ${crackTime(crackSeconds(text))}.` : '')
  }

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (safe) {
      onSubmit?.(password)
      setNews('Contraseña segura')
      return
    }
    setNews(`Falta ${missing(password, min)}`)
    if (calm()) return
    // the time refuses, and what is missing flashes
    play(
      value.current,
      [0, -9, 7, -5, 3, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      420,
    )
    met.forEach((done, i) => {
      if (done) return
      play(
        chips.current[i],
        [{ boxShadow: 'inset 0 0 0 1.5px var(--cv-accent, #578200)' }, { boxShadow: 'inset 0 0 0 1.5px transparent' }],
        800,
        i * 50,
      )
    })
  }

  return (
    <div className="pw" data-level={password ? count : undefined} data-safe={safe || undefined}>
      <div className="pw-head">
        <label htmlFor={id}>{label}</label>
        <span className="pw-verdict" aria-hidden="true">
          <svg viewBox="0 0 12 12">
            <path d="M2.5 6.4l2.2 2.1 4.8-5" />
          </svg>
          {verdict(password, min) || 'Vacía'}
        </span>
      </div>

      <div className="pw-field" onClick={() => input.current?.focus()}>
        <input
          ref={input}
          id={id}
          className="pw-input"
          type={shown ? 'text' : 'password'}
          value={password}
          placeholder="Escribe una contraseña"
          autoComplete="new-password"
          spellCheck={false}
          aria-describedby={`${id}-time`}
          onChange={(event) => type(event.target.value)}
          onKeyDown={onKey}
        />
        <button
          type="button"
          className="pw-eye"
          data-open={shown || undefined}
          aria-label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={shown}
          onClick={() => setShown((open) => !open)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5Z" />
            <circle className="pw-pupil" cx="10" cy="10" r="2.3" />
            <path className="pw-slash" d="M4.5 4.5l11 11" />
          </svg>
        </button>
      </div>

      <div className="pw-time" id={`${id}-time`}>
        <span>{password ? 'Se descifra en' : 'Tiempo para adivinarla'}</span>
        <strong ref={value} className="pw-value" aria-label={time}>
          {[...time].map((char, i) => (
            <span key={`${i}-${char}`} data-char aria-hidden="true">
              {char}
            </span>
          ))}
        </strong>
      </div>

      <ul className="pw-rules" aria-label="Requisitos">
        {RULES.map((rule, i) => (
          <li
            key={i}
            ref={(el) => {
              chips.current[i] = el
            }}
            className="pw-rule"
            data-met={met[i] || undefined}
            data-next={i === next || undefined}
            aria-label={`${rule.label(min)}: ${met[i] ? 'cumplido' : 'pendiente'}`}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="6" r="4.6" />
              <path d="M3.7 6.2l1.5 1.5 3.1-3.3" />
            </svg>
            {rule.label(min)}
          </li>
        ))}
      </ul>

      <p className="pw-hidden" role="status">
        {news}
      </p>
    </div>
  )
}
