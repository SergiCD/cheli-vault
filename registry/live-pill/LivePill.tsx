import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Mic, MicOff, Pause, Phone, PhoneOff, Play, Square, Timer, X } from 'lucide-react'
import { type Activity, clock, pull, shape, type Spring, springiness } from './shape'

/*
 * Live pill: a black pill that shows what is going on (a timer, a call, a
 * voice note) and morphs between them. Tap it and it opens into a card with
 * its controls; end it and it shrinks into a short "done" before it rests.
 * The shape is three springs (width, height, corners); the contents fade
 * through a blur as it changes.
 */

const TIMER = 5 * 60
const DONE = { timer: 'Tiempo', call: 'Llamada terminada', record: 'Nota guardada' } as const
const NAMES = { Nada: 'idle', Temporizador: 'timer', Llamada: 'call', Grabación: 'record' } as const

type Live = 'timer' | 'call' | 'record'

interface LivePillProps {
  /** What is going on when it appears. */
  activity?: keyof typeof NAMES
  /** Who is on the call. */
  caller?: string
  /** How much the pill overshoots as it changes shape, 0 to 100. */
  bounce?: number
}

export function LivePill({ activity = 'Llamada', caller = 'Marta Ruiz', bounce = 50 }: LivePillProps) {
  const [now, setNow] = useState<Activity>(NAMES[activity])
  const [open, setOpen] = useState(false)
  const [seconds, setSeconds] = useState(NAMES[activity] === 'timer' ? TIMER : 0)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(false)
  const [done, setDone] = useState('')
  const pill = useRef<HTMLDivElement>(null)
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    goal: shape(NAMES[activity], false),
    w: { at: shape(NAMES[activity], false).w, speed: 0 } as Spring,
    h: { at: shape(NAMES[activity], false).h, speed: 0 } as Spring,
    r: { at: shape(NAMES[activity], false).r, speed: 0 } as Spring,
    press: { at: 1, speed: 0 } as Spring,
    pressed: false,
  })

  function paint() {
    const s = m.current
    const el = pill.current
    if (!el) return
    el.style.width = `${s.w.at.toFixed(2)}px`
    el.style.height = `${s.h.at.toFixed(2)}px`
    el.style.borderRadius = `${Math.max(0, s.r.at).toFixed(2)}px`
    el.style.transform = `translateX(-50%) scale(${s.press.at.toFixed(4)})`
  }

  function advance(dt: number) {
    const s = m.current
    const { stiff, drag } = springiness(set.current.bounce)
    let moving = false
    if (pull(s.w, s.goal.w, dt, stiff, drag)) moving = true
    // height a touch slower than width, so it never looks like a plain zoom
    if (pull(s.h, s.goal.h, dt, stiff * 0.8, drag * 0.95)) moving = true
    if (pull(s.r, s.goal.r, dt, stiff, drag)) moving = true
    if (pull(s.press, s.pressed ? 0.95 : 1, dt, 700, 24)) moving = true
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.w = { at: s.goal.w, speed: 0 }
      s.h = { at: s.goal.h, speed: 0 }
      s.r = { at: s.goal.r, speed: 0 }
      s.press = { at: 1, speed: 0 }
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (time: number) => {
      const step = s.last ? Math.min(0.05, (time - s.last) / 1000) : 1 / 60
      s.last = time
      let moving = true
      for (let left = step; left > 0; left -= 1 / 240) moving = advance(1 / 240)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  const press = (on: boolean) => {
    m.current.pressed = on
    run()
  }

  function start(kind: Activity) {
    setNow(kind)
    setOpen(false)
    setSeconds(kind === 'timer' ? TIMER : 0)
    setPaused(false)
    setMuted(false)
  }

  function end(kind: Live) {
    setDone(DONE[kind])
    setNow('done')
    setOpen(false)
  }

  // the shape follows what it shows
  useLayoutEffect(() => {
    m.current.goal = shape(now, open)
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run reads the latest values from refs
  }, [now, open])

  useLayoutEffect(() => {
    set.current = { bounce }
  }, [bounce])

  // the settings panel picks what is going on
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new prop restarts the activity
    start(NAMES[activity])
  }, [activity])

  // the clock: a timer counts down, a call or a voice note counts up
  useEffect(() => {
    if (now === 'idle' || now === 'done' || paused) return
    const id = setInterval(() => setSeconds((was) => (now === 'timer' ? was - 1 : was + 1)), 1000)
    return () => clearInterval(id)
  }, [now, paused])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the timer ran out
    if (now === 'timer' && seconds <= 0) end('timer')
  }, [now, seconds])

  // "done" shows for a moment, then the pill rests
  useEffect(() => {
    if (now !== 'done') return
    const id = setTimeout(() => setNow('idle'), 1800)
    return () => clearTimeout(id)
  }, [now])

  // open, it closes with Escape or a tap anywhere else
  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => !pill.current?.contains(event.target as Node) && setOpen(false)
    const key = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sizes the pill once
  }, [])

  const time = clock(seconds)
  /** One face of the pill: shown when `on`, out of reach for keyboards and screen readers when not. */
  const face = (on: boolean) => ({ 'data-on': on || undefined, inert: !on })
  const small = (kind: Live) => face(now === kind && !open)
  const big = (kind: Live) => face(now === kind && open)
  const label = {
    timer: `Temporizador, ${time}`,
    call: `Llamada con ${caller}, ${time}`,
    record: `Nota de voz, ${time}`,
  }

  return (
    <div className="live">
      <div
        ref={pill}
        className="live-pill"
        data-open={open || undefined}
        onPointerDown={() => !open && now !== 'idle' && now !== 'done' && press(true)}
        onPointerUp={() => press(false)}
        onPointerLeave={() => press(false)}
        onClick={(event) => open && !(event.target as HTMLElement).closest('button') && setOpen(false)}
      >
        {(['timer', 'call', 'record'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            className="live-face live-small"
            aria-expanded={false}
            aria-label={`${label[kind]}. Abrir`}
            style={{ width: shape(kind, false).w }}
            onClick={() => setOpen(true)}
            {...small(kind)}
          >
            {kind === 'timer' && <Timer className="live-orange" size={17} strokeWidth={2.4} aria-hidden="true" />}
            {kind === 'call' && <Phone className="live-green" size={16} strokeWidth={2.4} aria-hidden="true" />}
            {kind === 'record' && <i className="live-dot" aria-hidden="true" />}
            <span data-kind={kind}>{time}</span>
          </button>
        ))}

        <div className="live-face live-big" style={{ width: 300 }} {...big('timer')}>
          <div className="live-words">
            <span>Temporizador</span>
            <strong className="live-orange">{time}</strong>
          </div>
          <button
            type="button"
            className="live-button"
            aria-label={paused ? 'Seguir' : 'Pausar'}
            onClick={() => setPaused((was) => !was)}
          >
            {paused ? (
              <Play size={18} strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <Pause size={18} strokeWidth={2.4} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="live-button"
            data-tone="orange"
            aria-label="Parar el temporizador"
            onClick={() => end('timer')}
          >
            <X size={18} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>

        <div className="live-face live-big" style={{ width: 300 }} {...big('call')}>
          <span className="live-avatar" aria-hidden="true">
            {caller
              .split(' ')
              .map((word) => word[0])
              .join('')
              .slice(0, 2)}
          </span>
          <div className="live-words">
            <span>{caller}</span>
            <strong>{time}</strong>
          </div>
          <button
            type="button"
            className="live-button"
            aria-pressed={muted}
            aria-label="Silenciar"
            onClick={() => setMuted((was) => !was)}
          >
            {muted ? (
              <MicOff size={18} strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <Mic size={18} strokeWidth={2.4} aria-hidden="true" />
            )}
          </button>
          <button type="button" className="live-button" data-tone="red" aria-label="Colgar" onClick={() => end('call')}>
            <PhoneOff size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>

        <div className="live-face live-big" style={{ width: 300 }} {...big('record')}>
          <i className="live-dot" aria-hidden="true" />
          <div className="live-words">
            <span>Nota de voz</span>
            <strong>{time}</strong>
          </div>
          <button
            type="button"
            className="live-button"
            data-tone="red"
            aria-label="Parar y guardar"
            onClick={() => end('record')}
          >
            <Square size={15} strokeWidth={0} fill="currentColor" aria-hidden="true" />
          </button>
        </div>

        <div
          className="live-face live-small live-done"
          role="status"
          style={{ width: shape('done', false).w }}
          {...face(now === 'done')}
        >
          <Check className="live-green" size={16} strokeWidth={2.8} aria-hidden="true" />
          <span>{done}</span>
        </div>
      </div>

      <div className="live-start" role="group" aria-label="Empezar">
        {(
          [
            ['timer', 'Temporizador', Timer],
            ['call', 'Llamada', Phone],
            ['record', 'Grabar', Mic],
          ] as const
        ).map(([kind, name, Icon]) => (
          <button
            key={kind}
            type="button"
            data-on={now === kind || undefined}
            onClick={() => (now === kind ? end(kind) : start(kind))}
          >
            <Icon size={15} strokeWidth={2.4} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
