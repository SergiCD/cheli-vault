import { useEffect, useId, useRef, useState } from 'react'
import { RULES, check, missing, verdict } from './rules'

/*
 * Password strength: a pin-tumbler lock, seen cut open. Each rule the
 * password meets lifts one pin until the gap between its two halves sits on
 * the shear line, with a click and a small overshoot; break the rule and the
 * pin drops back. With all four pins set, the keyhole beside them turns and
 * the lock reads "Segura". Press Enter on a weak password and the pins rattle
 * in their chambers. The eye that shows the password opens halfway under the
 * pointer, before you press it.
 */

interface PasswordStrengthProps {
  /** Fewest characters the first pin asks for. */
  min?: number
  placeholder?: string
  /** Called with the password when Enter is pressed and all four pins are set. */
  onAccept?: (password: string) => void
}

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })

function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < 0.001 && Math.abs(s.speed) < 0.01) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

/* the cut-open lock, in SVG units */
const SHEAR = 58
const LIFT = 16
const PINS = [118, 162, 206, 250]
const DRIVER = 22
const KEY = 26
const FLOOR = 100

/** A coil spring from the top of the chamber down to the driver pin. */
function coil(x: number, bottom: number) {
  const top = 14
  const turns = 5
  const step = (bottom - top) / (turns * 2)
  let d = `M${x} ${top}`
  for (let i = 1; i <= turns * 2; i++) d += ` L${x + (i % 2 ? 5 : -5)} ${top + step * i}`
  return `${d} L${x} ${bottom}`
}

export function PasswordStrength({ min = 8, placeholder = 'Crea una contraseña', onAccept }: PasswordStrengthProps) {
  const id = useId()
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [news, setNews] = useState('')
  const met = check(password, min)
  const all = met.every(Boolean)
  const word = verdict(password, min)

  const field = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const eye = useRef<SVGSVGElement>(null)
  const m = useRef({
    raf: 0,
    last: 0,
    pins: PINS.map(() => spring()),
    clicks: PINS.map(() => spring()),
    goals: PINS.map(() => 0),
    turn: spring(),
    shake: spring(),
    lid: spring(),
    near: false,
    shown: false,
    all: false,
  })

  const paint = () => {
    const s = m.current
    const lock = svg.current
    if (lock) {
      s.pins.forEach((pin, i) => {
        const lift = pin.at * LIFT
        const keyTop = FLOOR - KEY - lift
        const driverTop = keyTop - DRIVER
        lock.querySelector(`[data-key="${i}"]`)?.setAttribute('y', String(keyTop))
        lock.querySelector(`[data-driver="${i}"]`)?.setAttribute('y', String(driverTop))
        lock.querySelector(`[data-coil="${i}"]`)?.setAttribute('d', coil(PINS[i], driverTop))
        lock.querySelector<SVGElement>(`[data-click="${i}"]`)?.style.setProperty('opacity', String(s.clicks[i].at))
      })
      lock.querySelector<SVGElement>('.pw-plug')?.setAttribute('transform', `rotate(${s.turn.at * 90} 40 58)`)
    }
    if (field.current) field.current.style.transform = s.shake.at ? `translateX(${s.shake.at}px)` : ''
    const lid = eye.current
    if (lid) {
      const open = s.lid.at
      lid.querySelector('.pw-lid')?.setAttribute('d', `M3 12 Q12 ${12 - 9 * open} 21 12`)
      lid.querySelector('.pw-under')?.setAttribute('d', `M3 12 Q12 ${12 + 9 * open} 21 12`)
      lid.querySelector<SVGElement>('.pw-iris')?.style.setProperty('opacity', String(Math.min(1, open * 1.6)))
      lid.querySelector<SVGElement>('.pw-lashes')?.style.setProperty('opacity', String(Math.max(0, 1 - open * 3)))
    }
  }

  const advance = (dt: number) => {
    const s = m.current
    let moving = false
    s.pins.forEach((pin, i) => {
      const before = pin.at
      moving = pull(pin, s.goals[i], 520, 15, dt) || moving
      // A click when the gap reaches the shear line on the way up.
      if (s.goals[i] === 1 && before < 1 && pin.at >= 1) s.clicks[i].at = 1
      moving = pull(s.clicks[i], 0, 140, 24, dt) || moving
    })
    moving = pull(s.turn, s.all ? 1 : 0, 260, 15, dt) || moving
    moving = pull(s.shake, 0, 900, 16, dt) || moving
    moving = pull(s.lid, s.shown ? 1 : s.near ? 0.45 : 0, 380, 20, dt) || moving
    return moving
  }

  const run = () => {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.pins.forEach((pin, i) => Object.assign(pin, spring(s.goals[i])))
      s.clicks.forEach((click) => Object.assign(click, spring()))
      Object.assign(s.turn, spring(s.all ? 1 : 0))
      Object.assign(s.shake, spring())
      Object.assign(s.lid, spring(s.shown ? 1 : 0))
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      let moving = false
      for (let left = time; left > 0; left -= 1 / 240) moving = advance(1 / 240)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  // The pins follow the rules as you type.
  useEffect(() => {
    const s = m.current
    s.goals = met.map(Number)
    s.all = all
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run reads the latest values from the ref
  }, [met.join(), all])

  useEffect(() => {
    paint()
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paint once on mount
  }, [])

  const lean = (near: boolean) => {
    m.current.near = near
    run()
  }

  const toggle = () => {
    m.current.shown = !shown
    setShown(!shown)
    run()
  }

  const submit = () => {
    const s = m.current
    if (all) {
      setNews('Contraseña segura')
      onAccept?.(password)
      return
    }
    // The pins rattle in their chambers and the field shakes it off.
    s.pins.forEach((pin, i) => (pin.speed += (i % 2 ? 1 : -1) * (s.goals[i] ? 3 : 9)))
    s.shake.speed += 260
    setNews(password ? `Aún falta ${missing(password, min)}` : 'Escribe una contraseña')
    run()
  }

  return (
    <div className="pw" data-set={all || undefined}>
      <div ref={field} className="pw-field">
        <label htmlFor={id} className="pw-hidden">
          Contraseña
        </label>
        <input
          id={id}
          className="pw-input"
          type={shown ? 'text' : 'password'}
          value={password}
          placeholder={placeholder}
          autoComplete="new-password"
          spellCheck={false}
          aria-describedby={`${id}-state`}
          onChange={(event) => setPassword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            submit()
          }}
        />
        <button
          type="button"
          className="pw-eye"
          aria-label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={shown}
          onClick={toggle}
          onPointerEnter={(event) => event.pointerType === 'mouse' && lean(true)}
          onPointerLeave={() => lean(false)}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && lean(true)}
          onBlur={() => lean(false)}
        >
          <svg ref={eye} viewBox="0 0 24 24" aria-hidden="true">
            <path className="pw-lid" d="M3 12 Q12 12 21 12" />
            <path className="pw-under" d="M3 12 Q12 12 21 12" />
            <circle className="pw-iris" cx="12" cy="12" r="3" />
            <path className="pw-lashes" d="M7 14.5l-1 2M12 15.5v2.2M17 14.5l1 2" />
          </svg>
        </button>
      </div>

      <svg ref={svg} className="pw-lock" viewBox="0 0 300 124" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="pw-stop-light" />
            <stop offset="1" className="pw-stop-dark" />
          </linearGradient>
        </defs>

        {/* the keyhole, seen from the front: it turns when every pin is set */}
        <circle cx="40" cy="58" r="32" className="pw-face" fill={`url(#${id}-metal)`} />
        <g className="pw-plug" transform="rotate(0 40 58)">
          <circle cx="40" cy="58" r="22" className="pw-plug-face" />
          <path d="M40 45a7 7 0 0 1 3.6 13l2.4 13.5h-12l2.4-13.5A7 7 0 0 1 40 45Z" className="pw-keyway" />
        </g>

        {/* the body, cut open along the pins */}
        <rect x="86" y="8" width="200" height="96" rx="16" className="pw-body" fill={`url(#${id}-metal)`} />
        <rect x="86" y={SHEAR} width="200" height="46" rx="16" className="pw-core" />
        {PINS.map((x, i) => (
          <g key={x} data-met={met[i] || undefined}>
            <rect x={x - 12} y="12" width="24" height="90" rx="7" className="pw-chamber" />
            <path data-coil={i} d={coil(x, FLOOR - KEY - DRIVER)} className="pw-coil" />
            <rect
              data-driver={i}
              x={x - 9}
              y={FLOOR - KEY - DRIVER}
              width="18"
              height={DRIVER}
              rx="4"
              className="pw-driver"
            />
            <rect data-key={i} x={x - 9} y={FLOOR - KEY} width="18" height={KEY} rx="6" className="pw-pin" />
            <rect data-click={i} x={x - 14} y={SHEAR - 1.5} width="28" height="3" rx="1.5" className="pw-click" />
            <text x={x} y="121" className="pw-mark">
              {RULES[i].mark(min)}
            </text>
          </g>
        ))}
        <line x1="92" y1={SHEAR} x2="280" y2={SHEAR} className="pw-shear" />
      </svg>

      <p id={`${id}-state`} className="pw-state">
        <span className="pw-word">{word || 'Cuatro pines, cuatro reglas'}</span>
        {all && (
          <svg className="pw-tick" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        )}
      </p>
      <p className="pw-hidden" role="status">
        {news}
      </p>
    </div>
  )
}
