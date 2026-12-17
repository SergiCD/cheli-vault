import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'

/*
 * Hold button: for actions you should not take by accident. Press and hold
 * and the colour blooms out from under your finger while the pill sinks and
 * its words tighten; let go early and it drains back. Hold to the end and it
 * plays a small sequence: the words blur away, the pill collapses into a
 * circle, a check draws itself with a pop, then the pill opens again with
 * the done message beside the check. After a moment it all unwinds. Space
 * and Enter hold it too. Under the mouse, a drop of the colour already
 * waits beneath the pointer, to say where the bloom will start.
 */

type Tone = 'ink' | 'danger'
/** idle → holding → collapse → check → done → (back to idle) */
type Phase = 'idle' | 'holding' | 'collapse' | 'check' | 'done'

interface HoldButtonProps {
  /** What the button says while waiting. */
  label?: string
  /** What it says once done. */
  done?: string
  /** Seconds you have to hold it. */
  duration?: number
  /** Ink for everyday actions, red for ones that destroy something. */
  tone?: Tone
  /** Seconds the done state stays before it unwinds; 0 keeps it. */
  resetAfter?: number
  onComplete?: () => void
}

/* the pill's height, which is also the circle it collapses into */
const HEIGHT = 56
/* when each step of the finish starts, in ms after the hold completes */
const AT_CHECK = 360
const AT_DONE = 900

export function HoldButton({
  label = 'Mantén para borrar',
  done = 'Borrado',
  duration = 1.2,
  tone = 'danger',
  resetAfter = 2,
  onComplete,
}: HoldButtonProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const root = useRef<HTMLButtonElement>(null)
  const sizer = useRef<HTMLSpanElement>(null)
  const doneSizer = useRef<HTMLSpanElement>(null)
  const state = useRef({ p: 0, holding: false, raf: 0, last: 0, locked: false })
  const settings = useRef({ duration, onComplete })
  const timers = useRef<number[]>([])

  useEffect(() => {
    settings.current = { duration, onComplete }
  }, [duration, onComplete])

  // the pill's width at rest and once done, measured from hidden copies of the words
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !sizer.current || !doneSizer.current) return
    el.style.setProperty('--w-idle', `${Math.ceil(sizer.current.offsetWidth) + 56}px`)
    el.style.setProperty('--w-done', `${Math.ceil(doneSizer.current.offsetWidth) + 26 + 48}px`)
  }, [label, done])

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.raf)
      timers.current.forEach((t) => window.clearTimeout(t))
    },
    [],
  )

  const paint = (p: number) => {
    root.current?.style.setProperty('--p', p.toFixed(4))
    root.current?.toggleAttribute('data-near', state.current.holding && p > 0.8)
  }

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const finish = () => {
    const s = state.current
    s.holding = false
    s.locked = true
    paint(1)
    setPhase('collapse')
    settings.current.onComplete?.()
    later(AT_CHECK, () => setPhase('check'))
    later(AT_DONE, () => setPhase('done'))
  }

  // after a while the finish unwinds: the fill drains as the words come back
  useEffect(() => {
    if (phase !== 'done' || resetAfter <= 0) return
    const t = window.setTimeout(() => {
      state.current.locked = false
      setPhase('idle')
      loop()
    }, resetAfter * 1000)
    return () => window.clearTimeout(t)
    // loop reads everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, resetAfter])

  function loop() {
    const s = state.current
    cancelAnimationFrame(s.raf)
    s.last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000)
      s.last = now
      // filling is steady; draining is three times quicker, so a slip is forgiven fast
      s.p += s.holding ? dt / settings.current.duration : (-dt * 3) / settings.current.duration
      s.p = Math.min(1, Math.max(0, s.p))
      paint(s.p)
      if (s.p >= 1 && s.holding) {
        finish()
        return
      }
      if (s.holding || s.p > 0) s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Start holding; the colour blooms from (x, y) inside the pill. */
  const start = (x?: number, y?: number) => {
    const s = state.current
    const el = root.current
    if (s.locked || s.holding || !el) return
    const w = el.offsetWidth
    const ox = x ?? w / 2
    const oy = y ?? HEIGHT / 2
    // far enough to reach the furthest corner
    const reach = Math.hypot(Math.max(ox, w - ox), Math.max(oy, HEIGHT - oy))
    el.style.setProperty('--ox', `${ox}px`)
    el.style.setProperty('--oy', `${oy}px`)
    el.style.setProperty('--reach', `${reach}px`)
    s.holding = true
    setPhase('holding')
    loop()
  }

  const stop = () => {
    const s = state.current
    if (!s.holding) return
    s.holding = false
    root.current?.removeAttribute('data-near')
    setPhase('idle')
    loop()
  }

  const finished = phase === 'collapse' || phase === 'check' || phase === 'done'

  return (
    <button
      ref={root}
      type="button"
      className="hold"
      data-tone={tone}
      data-phase={phase}
      style={{ '--p': 0, '--h': `${HEIGHT}px` } as CSSProperties}
      aria-label={finished ? done : `${label}. Mantén pulsado para confirmar.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // scripted pointers (the demo) have nothing to capture
        }
        const box = event.currentTarget.getBoundingClientRect()
        start(event.clientX - box.left, event.clientY - box.top)
      }}
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || state.current.holding) return
        const box = event.currentTarget.getBoundingClientRect()
        event.currentTarget.style.setProperty('--ox', `${event.clientX - box.left}px`)
        event.currentTarget.style.setProperty('--oy', `${event.clientY - box.top}px`)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) start()
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') stop()
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="hold-face" aria-hidden="true">
        <span className="hold-label">{label}</span>
        {/* the colour, blooming from the press point, with the words in its own ink */}
        <span className="hold-fill">
          <span className="hold-label">{label}</span>
        </span>
        <span className="hold-done">
          <svg width="22" height="22" viewBox="0 0 22 22">
            <path d="M5.5 11.5 9.5 15.5 16.5 7" />
          </svg>
          <span className="hold-done-text">{done}</span>
        </span>
      </span>
      {/* hidden copies that give the pill its widths */}
      <span className="hold-measure" aria-hidden="true">
        <span ref={sizer}>{label}</span>
        <span ref={doneSizer}>{done}</span>
      </span>
      <span className="hold-sr" aria-live="polite">
        {finished ? done : ''}
      </span>
    </button>
  )
}
