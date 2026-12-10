import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * Elastic slider: a fat pill with its label inside and the value at the end.
 * Drag past either end and the whole pill stretches after the pointer and
 * squashes like a rubber band, harder the further you pull; let go and it
 * springs back with a wobble. Arrow keys, Home and End move it too, and
 * pushing against an end gives it a bump.
 */

interface ElasticSliderProps {
  /** The name inside the pill. */
  label?: string
  /** Starting value, 0..100. */
  defaultValue?: number
  /** How far the pill can stretch past an end, in pixels. */
  stretch?: number
  /** How much each arrow key moves it. */
  step?: number
  /** Called whenever the value changes. */
  onChange?: (value: number) => void
  className?: string
}

const clamp = (n: number) => Math.min(100, Math.max(0, n))

export function ElasticSlider({
  label = 'Volumen',
  defaultValue = 48,
  stretch = 70,
  step = 5,
  onChange,
  className,
}: ElasticSliderProps) {
  const [value, setValue] = useState(clamp(defaultValue))
  const [held, setHeld] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  // the stretch, in px: negative past the start, positive past the end
  const spring = useRef({ x: 0, v: 0, raf: 0 })
  const limit = useRef(stretch)

  useEffect(() => {
    limit.current = stretch
  }, [stretch])

  useEffect(() => () => cancelAnimationFrame(spring.current.raf), [])

  // the pill reads how far it is pulled past each end, in px
  const paint = (x: number) => {
    root.current?.style.setProperty('--left', Math.max(0, -x).toFixed(2))
    root.current?.style.setProperty('--right', Math.max(0, x).toFixed(2))
  }

  const pull = (overshoot: number) => {
    cancelAnimationFrame(spring.current.raf)
    // a rubber band: easy at first, harder the further it goes
    const max = limit.current
    const x = Math.sign(overshoot) * max * (1 - Math.exp(-Math.abs(overshoot) / (max * 1.6)))
    spring.current.x = x
    spring.current.v = 0
    paint(x)
  }

  /** Spring the stretch back to 0, optionally with a kick. */
  const release = (kick = 0) => {
    const s = spring.current
    s.v += kick
    cancelAnimationFrame(s.raf)
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      // stiff and loosely damped: it snaps past rest a few times, then settles
      s.v += (-380 * s.x - 11 * s.v) * dt
      s.x += s.v * dt
      if (Math.abs(s.x) < 0.05 && Math.abs(s.v) < 0.5) {
        s.x = 0
        paint(0)
        return
      }
      paint(s.x)
      s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  const set = (next: number) => {
    const n = clamp(Math.round(next))
    setValue(n)
    onChange?.(n)
  }

  /** Move by a step; pushing against an end bumps the pill instead. */
  const nudge = (by: number) => {
    if ((by < 0 && value === 0) || (by > 0 && value === 100)) {
      release(Math.sign(by) * 420)
      return
    }
    set(value + by)
  }

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    // measure the resting track, not the stretched pill
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left
    set((x / box.width) * 100)
    if (x < 0) pull(x)
    else if (x > box.width) pull(x - box.width)
    else pull(0)
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    setHeld(true)
    follow(event)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (held) follow(event)
  }

  const onPointerUp = () => {
    if (!held) return
    setHeld(false)
    release()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, () => void> = {
      ArrowRight: () => nudge(step),
      ArrowUp: () => nudge(step),
      ArrowLeft: () => nudge(-step),
      ArrowDown: () => nudge(-step),
      PageUp: () => nudge(step * 2),
      PageDown: () => nudge(-step * 2),
      Home: () => set(0),
      End: () => set(100),
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    move()
  }

  const text = (
    <>
      <span className="elastic-label">{label}</span>
      <span className="elastic-value">{value}%</span>
    </>
  )

  return (
    <div
      ref={root}
      className={['elastic', className].filter(Boolean).join(' ')}
      data-held={held || undefined}
      style={{ '--value': value / 100 } as CSSProperties}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value}%`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <div className="elastic-pill" aria-hidden="true">
        <div className="elastic-text">{text}</div>
        {/* the fill carries a light copy of the text, cut to its width */}
        <div className="elastic-fill">
          <div className="elastic-text elastic-text-on">{text}</div>
        </div>
      </div>
    </div>
  )
}
