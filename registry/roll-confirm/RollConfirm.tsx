import { type MouseEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { arrives, arrow, notch, PAD, RADIUS, RUN, squash, TRACK, turnAt } from './roll'

/*
 * Roll to confirm: the knob is a ball that really rolls, a mark near its rim
 * going round. It flattens the words as it goes over them, and if you let go
 * too soon it rolls back and they stand up again. At the end it hits the wall,
 * its arrow folds into a tick and the colour runs back along the track.
 * With the pointer on the track it already rolls a little way forward, leaning into the
 * words, to show which way to go.
 */

interface RollConfirmProps {
  label?: string
  done?: string
  /** How heavy the wheel is, 0 to 100: a heavy one is slower to come back. */
  weight?: number
  /** Seconds until it can be used again. With 0 it stays confirmed. */
  again?: number
  onConfirm?: () => void
}

const spring = () => ({ at: 0, speed: 0 })
/** How far the ball rolls out on its own when the pointer is over it, in pixels. */
const PEEK = 14

export function RollConfirm({
  label = 'Desliza para pagar',
  done = 'Pagado',
  weight = 40,
  again = 2.6,
  onConfirm,
}: RollConfirmProps) {
  const [confirmed, setConfirmed] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const wheel = useRef<HTMLButtonElement>(null)
  const words = useRef<HTMLSpanElement>(null)
  const lines = useRef<(SVGLineElement | null)[]>([])
  const mark = useRef<SVGCircleElement>(null)
  const set = useRef({ weight })
  const m = useRef({
    raf: 0,
    last: 0,
    timer: 0,
    /** The middle of the wheel, from its start. */
    x: 0,
    speed: 0,
    /** Where it goes by itself: back home, or to the end. */
    goal: 0,
    hand: null as null | { x0: number; x: number; moved: boolean },
    done: false,
    tick: spring(),
    flood: spring(),
    /** The track: how far the wheel knocked it, and how it leans. */
    knock: spring(),
    tilt: spring(),
  })

  function paint() {
    const s = m.current
    if (!root.current || !wheel.current || !words.current) return
    root.current.style.transform = `translateX(${s.knock.at.toFixed(2)}px) rotate(${s.tilt.at.toFixed(3)}deg)`
    root.current.style.setProperty('--x', `${(s.x + PAD + RADIUS).toFixed(2)}px`)
    root.current.style.setProperty('--flood', s.flood.at.toFixed(4))
    wheel.current.style.transform = `translateX(${s.x.toFixed(2)}px)`
    arrow(s.tick.at).forEach((ends, i) => {
      const el = lines.current[i]
      if (!el) return
      ;['x1', 'y1', 'x2', 'y2'].forEach((name, k) => el.setAttribute(name, ends[k].toFixed(2)))
      if (i === 2) el.style.opacity = String(Math.max(0, 1 - s.tick.at * 1.4))
    })
    const dot = notch(turnAt(s.x))
    mark.current?.setAttribute('cx', dot.x.toFixed(2))
    mark.current?.setAttribute('cy', dot.y.toFixed(2))
    const front = s.x + PAD + RADIUS * 2
    for (const letter of words.current.children as HTMLCollectionOf<HTMLElement>) {
      const { lean, push, tall, seen } = squash(words.current.offsetLeft + letter.offsetLeft + 4 - front)
      letter.style.transform = `translateX(${push.toFixed(2)}px) skewX(${lean.toFixed(1)}deg) scaleY(${tall.toFixed(3)})`
      letter.style.opacity = seen.toFixed(3)
    }
  }

  function advance(dt: number) {
    const s = m.current
    const heavy = set.current.weight / 100
    const ease = (it: { at: number; speed: number }, goal: number, stiff: number, drag: number) => {
      it.speed += ((goal - it.at) * stiff - it.speed * drag) * dt
      it.at += it.speed * dt
      if (Math.abs(goal - it.at) > 0.002 || Math.abs(it.speed) > 0.02) return true
      it.at = goal
      it.speed = 0
      return false
    }
    let moving = s.hand !== null
    if (s.hand) {
      // the hand pulls it by a short string: it lags a little, and rolls
      const to = Math.max(0, Math.min(RUN, s.hand.x - s.hand.x0))
      s.speed += ((to - s.x) * 1500 - s.speed * 70) * dt
    } else {
      const home = s.goal === 0
      const stiff = home ? 70 - heavy * 48 : 190
      s.speed += ((s.goal - s.x) * stiff - s.speed * (home ? 7 - heavy * 2 : 12)) * dt
    }
    s.x += s.speed * dt
    if (s.x <= 0) {
      // it bumps against the start, less each time
      s.x = 0
      if (s.speed < -24) s.knock.speed += s.speed * 0.12
      s.speed = s.speed < -24 ? -s.speed * 0.3 : 0
    }
    if (s.x >= RUN) {
      if (!s.done) arrive()
      s.x = RUN
      s.speed = 0
    }
    if (s.x !== s.goal || s.speed !== 0) moving = true
    const others = [
      ease(s.tick, +s.done, s.done ? 210 : 340, s.done ? 15 : 34),
      ease(s.flood, +s.done, s.done ? 46 : 190, s.done ? 13 : 28),
      ease(s.knock, 0, 420, 17),
      ease(s.tilt, s.done ? 0 : (s.x / RUN) * 1.5, 210, 13),
    ]
    return moving || others.some(Boolean)
  }

  function arrive() {
    const s = m.current
    s.done = true
    s.goal = RUN
    s.hand = null
    s.knock.speed += Math.min(260, 110 + s.speed * 0.16)
    setConfirmed(true)
    onConfirm?.()
    window.clearTimeout(s.timer)
    if (again > 0)
      s.timer = window.setTimeout(() => {
        s.done = false
        s.goal = 0
        setConfirmed(false)
        run()
      }, again * 1000)
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.x = s.hand ? Math.max(0, Math.min(RUN, s.hand.x - s.hand.x0)) : s.goal
      if (s.x >= RUN && !s.done) arrive()
      s.speed = 0
      s.tick.at = +s.done
      s.flood.at = +s.done
      s.knock = spring()
      s.tilt = spring()
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      let moving = true
      for (let left = time; left > 0; left -= 1 / 240) moving = advance(1 / 240)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  useLayoutEffect(() => {
    set.current = { weight }
  }, [weight])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      window.clearTimeout(s.timer)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only draws the first frame
  }, [])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const s = m.current
    if (event.button !== 0 || s.done) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    s.goal = 0
    s.hand = { x0: event.clientX - s.x, x: event.clientX, moved: false }
    run()
  }

  const onPointerMove = (event: PointerEvent) => {
    const { hand } = m.current
    if (!hand) return
    if (Math.abs(event.clientX - hand.x) > 3) hand.moved = true
    hand.x = event.clientX
    run()
  }

  /** Over it, the ball rolls out a little; away, it rolls home. */
  const peek = (on: boolean) => {
    const s = m.current
    if (s.done || s.hand || (s.goal !== 0 && s.goal !== PEEK)) return
    s.goal = on ? PEEK : 0
    run()
  }

  const letGo = () => {
    const s = m.current
    if (!s.hand) return
    // a press alone never confirms: it rolls a little, to show the way
    if (!s.hand.moved && s.x < 4) s.speed = 330
    s.goal = s.hand.moved && arrives(s.x, s.speed) ? RUN : 0
    s.hand = null
    run()
  }

  // from the keyboard, or a screen reader, it goes all the way by itself
  const onClick = (event: MouseEvent) => {
    const s = m.current
    if (event.detail !== 0 || s.done || s.speed !== 0) return
    s.goal = RUN
    run()
  }

  return (
    <div
      ref={root}
      className="roll"
      data-done={confirmed || undefined}
      style={{ width: TRACK.w, height: TRACK.h }}
      onPointerEnter={(event) => event.pointerType === 'mouse' && peek(true)}
      onPointerLeave={() => peek(false)}
    >
      <span className="roll-trail" />
      <span ref={words} className="roll-words" aria-hidden="true">
        {[...label].map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </span>
      <span className="roll-flood" aria-hidden="true">
        <span>{done}</span>
      </span>
      <button
        ref={wheel}
        type="button"
        aria-label={label}
        aria-disabled={confirmed || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onFocus={(event) => event.currentTarget.matches(':focus-visible') && peek(true)}
        onBlur={() => peek(false)}
        onClick={onClick}
      >
        <svg viewBox="-26 -26 52 52" width={52} height={52} aria-hidden="true">
          <circle ref={mark} className="roll-mark" r={2.4} />
          {[0, 1, 2].map((i) => (
            <line
              key={i}
              ref={(el) => {
                lines.current[i] = el
              }}
            />
          ))}
        </svg>
      </button>
      <p className="roll-live" aria-live="polite">
        {confirmed && done}
      </p>
    </div>
  )
}
