import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * Elastic slider: a volume-style slider with − and + at its ends. Drag past
 * either end and the bar stretches after the pointer, harder the further you
 * pull, like a rubber band; let go and it springs back with a little wobble.
 * The bar thickens while held, and the end buttons, arrow keys, Home and End
 * all move it too (pushing against an end gives it a small bump).
 */

interface ElasticSliderProps {
  /** Starting value, 0..100. */
  defaultValue?: number
  /** How far the bar can stretch past an end, in pixels. */
  stretch?: number
  /** How much each −/+ press or arrow key moves it. */
  step?: number
  /** Show the value above the bar. */
  showValue?: boolean
  /** Called whenever the value changes. */
  onChange?: (value: number) => void
  className?: string
}

const clamp = (n: number) => Math.min(100, Math.max(0, n))

export function ElasticSlider({
  defaultValue = 40,
  stretch = 28,
  step = 10,
  showValue = true,
  onChange,
  className,
}: ElasticSliderProps) {
  const [value, setValue] = useState(clamp(defaultValue))
  const [held, setHeld] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  // the stretch, in px: negative past the start, positive past the end
  const spring = useRef({ x: 0, v: 0, raf: 0 })
  const limit = useRef(stretch)

  useEffect(() => {
    limit.current = stretch
  }, [stretch])

  useEffect(() => () => cancelAnimationFrame(spring.current.raf), [])

  // the bar reads how far it is pulled past each end, in px
  const paint = (x: number) => {
    root.current?.style.setProperty('--left', Math.max(0, -x).toFixed(2))
    root.current?.style.setProperty('--right', Math.max(0, x).toFixed(2))
  }

  const pull = (overshoot: number) => {
    cancelAnimationFrame(spring.current.raf)
    // a rubber band: easy at first, harder the further it goes
    const max = limit.current
    const x = Math.sign(overshoot) * max * (1 - Math.exp(-Math.abs(overshoot) / (max * 2.2)))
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
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      // stiff, lightly damped: it overshoots once or twice, then rests
      s.v += (-420 * s.x - 18 * s.v) * dt
      s.x += s.v * dt
      if (Math.abs(s.x) < 0.05 && Math.abs(s.v) < 0.5) {
        s.x = 0
        paint(0)
        return
      }
      paint(s.x)
      s.raf = requestAnimationFrame(step)
    }
    s.raf = requestAnimationFrame(step)
  }

  const set = (next: number) => {
    const n = clamp(Math.round(next))
    setValue(n)
    onChange?.(n)
  }

  /** Move by a step; pushing against an end bumps the bar instead. */
  const nudge = (by: number) => {
    if ((by < 0 && value === 0) || (by > 0 && value === 100)) {
      release(Math.sign(by) * 160)
      return
    }
    set(value + by)
  }

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = track.current?.getBoundingClientRect()
    if (!box) return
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

  return (
    <div
      ref={root}
      className={['elastic', className].filter(Boolean).join(' ')}
      data-held={held || undefined}
      style={{ '--value': value / 100 } as CSSProperties}
    >
      {showValue && (
        <output className="elastic-value" aria-hidden="true">
          {value}
        </output>
      )}
      <div className="elastic-row">
        <button type="button" className="elastic-end elastic-low" aria-label="Bajar" onClick={() => nudge(-step)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <div
          ref={track}
          className="elastic-track"
          role="slider"
          tabIndex={0}
          aria-label="Volumen"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <div className="elastic-bar">
            <div className="elastic-fill" />
          </div>
        </div>
        <button type="button" className="elastic-end elastic-high" aria-label="Subir" onClick={() => nudge(step)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
