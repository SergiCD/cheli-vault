import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * Hold button: for actions you should not take by accident. Press and hold
 * and a fill sweeps across the pill while it sinks a little under your
 * finger; let go early and the fill drains back. Hold to the end and it
 * pops into a check with the done message, then resets after a moment.
 * Space and Enter hold it too.
 */

type Tone = 'ink' | 'danger'

interface HoldButtonProps {
  /** What the button says while waiting. */
  label?: string
  /** What it says once done. */
  done?: string
  /** Seconds you have to hold it. */
  duration?: number
  /** Ink for everyday actions, red for ones that destroy something. */
  tone?: Tone
  /** Seconds the done state stays before it resets; 0 keeps it. */
  resetAfter?: number
  onComplete?: () => void
}

export function HoldButton({
  label = 'Mantén para borrar',
  done = 'Borrado',
  duration = 1.2,
  tone = 'danger',
  resetAfter = 2,
  onComplete,
}: HoldButtonProps) {
  const [finished, setFinished] = useState(false)
  const root = useRef<HTMLButtonElement>(null)
  const state = useRef({ p: 0, holding: false, raf: 0, last: 0, finished: false })
  const settings = useRef({ duration, onComplete })

  useEffect(() => {
    settings.current = { duration, onComplete }
  }, [duration, onComplete])

  useEffect(() => () => cancelAnimationFrame(state.current.raf), [])

  // after a while the done state clears and the button is ready again
  useEffect(() => {
    if (!finished || resetAfter <= 0) return
    const t = window.setTimeout(() => {
      state.current.finished = false
      state.current.p = 0
      root.current?.style.setProperty('--p', '0')
      setFinished(false)
    }, resetAfter * 1000)
    return () => window.clearTimeout(t)
  }, [finished, resetAfter])

  const loop = () => {
    const s = state.current
    cancelAnimationFrame(s.raf)
    s.last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000)
      s.last = now
      // filling is steady; draining is three times quicker, so a slip is forgiven fast
      s.p += s.holding ? dt / settings.current.duration : (-dt * 3) / settings.current.duration
      s.p = Math.min(1, Math.max(0, s.p))
      root.current?.style.setProperty('--p', s.p.toFixed(4))
      root.current?.toggleAttribute('data-near', s.holding && s.p > 0.75)
      if (s.p >= 1 && s.holding) {
        s.holding = false
        s.finished = true
        root.current?.removeAttribute('data-holding')
        root.current?.removeAttribute('data-near')
        setFinished(true)
        settings.current.onComplete?.()
        return
      }
      if (s.holding || s.p > 0) s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  const start = () => {
    const s = state.current
    if (s.finished || s.holding) return
    s.holding = true
    root.current?.setAttribute('data-holding', '')
    loop()
  }

  const stop = () => {
    const s = state.current
    root.current?.removeAttribute('data-holding')
    root.current?.removeAttribute('data-near')
    if (!s.holding) return
    s.holding = false
    loop()
  }

  return (
    <button
      ref={root}
      type="button"
      className="hold"
      data-tone={tone}
      data-done={finished || undefined}
      style={{ '--p': 0 } as CSSProperties}
      aria-label={finished ? done : `${label}. Mantén pulsado para confirmar.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // scripted pointers (the demo) have nothing to capture
        }
        start()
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
        <span className="hold-text">{label}</span>
        {/* the same words in the fill's colour, revealed as it sweeps */}
        <span className="hold-fill">
          <span className="hold-text">{label}</span>
        </span>
        <span className="hold-done">
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path d="M4 9.5 7.5 13 14 5.5" />
          </svg>
          {done}
        </span>
      </span>
      <span className="hold-sr" aria-live="polite">
        {finished ? done : ''}
      </span>
    </button>
  )
}
