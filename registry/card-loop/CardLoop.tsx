import { type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { landOn, placeOf, poseOf } from './loop'

/*
 * Card loop: a carousel in depth. The cards wait in a line that runs away from
 * you; drag and the whole line moves with your hand, the front card swinging
 * out like a door and going round to the back. Throw it and several go by.
 * Press the front one for the next, or one behind to bring it forward.
 */

export interface LoopCard {
  title: string
  /** The picture. Without one, the card is a plain grey. */
  src?: string
}

interface CardLoopProps {
  cards?: readonly LoopCard[]
  /** Move on by itself. */
  auto?: boolean
  /** Seconds between cards, with `auto` on. */
  every?: number
  /** How much it rocks when a card arrives, 0 to 100. */
  bounce?: number
  /** Radius of the corners, in pixels. */
  corner?: number
  /** Called with the card that comes to the front, counting from 0. */
  onChange?: (index: number) => void
}

const BLANKS: readonly LoopCard[] = [
  { title: 'Uno' },
  { title: 'Dos' },
  { title: 'Tres' },
  { title: 'Cuatro' },
  { title: 'Cinco' },
]
/** How far the hand goes to move one card on. */
const REACH = 150

const wrap = (n: number, count: number) => ((n % count) + count) % count

export function CardLoop({
  cards = BLANKS,
  auto = false,
  every = 4,
  bounce = 45,
  corner = 26,
  onChange,
}: CardLoopProps) {
  const count = cards.length
  const [front, setFront] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const faces = useRef<(HTMLButtonElement | null)[]>([])
  const set = useRef({ bounce, count })
  const m = useRef({
    raf: 0,
    last: 0,
    /** Where the loop is, in cards; it keeps counting past the last one. */
    at: 0,
    speed: 0,
    goal: 0,
    over: false,
    held: null as null | {
      x: number
      from: number
      to: number
      fast: number
      time: number
      card: number
      moved: boolean
    },
    /** The press was already dealt with, so the click that follows must not. */
    pressed: false,
  })

  function paint() {
    const s = m.current
    const { count } = set.current
    // at speed the whole line leans into the turn
    const lean = Math.max(-12, Math.min(12, s.speed * 1.5))
    faces.current.forEach((el, i) => {
      if (!el) return
      const place = placeOf(i, s.at, count)
      const pose = poseOf(place, count)
      el.style.transform = `perspective(760px) translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotateY(${(pose.turn - lean).toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`
      el.style.zIndex = String(pose.above ? 100 : 50 - Math.round(place < 0 ? count : place))
      el.style.opacity = pose.light.toFixed(3)
      el.style.visibility = pose.light === 0 ? 'hidden' : ''
      // only the card in front says its name
      el.style.setProperty('--near', Math.max(0, 1 - Math.abs(place) * 2.2).toFixed(3))
    })
  }

  function advance(dt: number) {
    const s = m.current
    const { held } = s
    const goal = held ? held.to : s.goal
    const [stiff, drag] = held ? [900, 60] : [110, 19 - set.current.bounce * 0.1]
    s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
    s.at += s.speed * dt
    if (held) return true
    if (Math.abs(goal - s.at) > 0.0008 || Math.abs(s.speed) > 0.01) return true
    s.at = goal
    s.speed = 0
    return false
  }

  function wake() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.at = s.held ? Math.round(s.held.to) : s.goal
      s.speed = 0
      paint()
      return
    }
    if (s.raf) return
    s.last = performance.now()
    const tick = (now: number) => {
      let time = Math.min(0.05, (now - s.last) / 1000)
      s.last = now
      let moving = true
      while (time > 0) {
        const dt = Math.min(time, 1 / 120)
        moving = advance(dt)
        time -= dt
      }
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function go(goal: number) {
    const s = m.current
    s.goal = goal
    const next = wrap(goal, count)
    if (next !== front) {
      const inside = root.current?.contains(document.activeElement)
      setFront(next)
      if (inside) faces.current[next]?.focus({ preventScroll: true })
      onChange?.(next)
    }
    wake()
  }

  useLayoutEffect(() => {
    set.current = { bounce, count }
  }, [bounce, count])

  useLayoutEffect(() => {
    paint()
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the cards once
  }, [])

  // the timer waits while a hand is on the cards or the page is hidden
  const next = useRef(go)
  useEffect(() => {
    next.current = go
  })
  useEffect(() => {
    if (!auto) return
    const timer = window.setInterval(() => {
      const s = m.current
      const busy = s.over || s.held || document.hidden || root.current?.contains(document.activeElement)
      if (!busy) next.current(s.goal + 1)
    }, every * 1000)
    return () => window.clearInterval(timer)
  }, [auto, every])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    s.pressed = false
    if (event.button !== 0 || s.held) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const card = faces.current.findIndex((el) => el?.contains(event.target as Node))
    s.held = { x: event.clientX, from: s.at, to: s.at, fast: 0, time: event.timeStamp, card, moved: false }
    wake()
  }

  const onPointerMove = (event: PointerEvent) => {
    const { held } = m.current
    if (!held) return
    const dx = event.clientX - held.x
    if (Math.abs(dx) > 5) held.moved = true
    if (!held.moved) return
    const to = held.from - dx / REACH
    const dt = Math.max(1, event.timeStamp - held.time) / 1000
    held.fast += ((to - held.to) / dt - held.fast) * 0.5
    held.to = to
    held.time = event.timeStamp
    wake()
  }

  const onPointerUp = (event: PointerEvent) => {
    const s = m.current
    const { held } = s
    if (!held) return
    s.held = null
    s.pressed = true
    if (event.type === 'pointercancel') go(Math.round(s.at))
    else if (held.moved) go(landOn(held.to, event.timeStamp - held.time < 70 ? held.fast : 0))
    else if (held.card >= 0) go(s.goal + (Math.round(placeOf(held.card, s.goal, count)) || 1))
    else wake()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    go(m.current.goal + by)
  }

  return (
    <div
      ref={root}
      className="loop"
      role="group"
      aria-roledescription="carrusel"
      aria-label="Tarjetas"
      onPointerEnter={(event) => {
        m.current.over = event.pointerType === 'mouse'
      }}
      onPointerLeave={() => {
        m.current.over = false
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      onClick={() => {
        // a press was dealt with on the way up; this is the keyboard
        if (m.current.pressed) m.current.pressed = false
        else go(m.current.goal + 1)
      }}
    >
      {cards.map((card, i) => (
        <button
          key={i}
          ref={(el) => {
            faces.current[i] = el
          }}
          type="button"
          className="loop-card"
          style={{ borderRadius: corner }}
          data-front={i === front || undefined}
          tabIndex={i === front ? 0 : -1}
          aria-hidden={i !== front}
          aria-label={`${card.title}. Pasar a la siguiente`}
        >
          {card.src && <img src={card.src} alt="" draggable={false} />}
          <span className="loop-name">
            {card.title}
            <small>
              {i + 1} de {count}
            </small>
          </span>
        </button>
      ))}
      <p className="loop-live" aria-live="polite">
        {cards[front]?.title}, {front + 1} de {count}
      </p>
    </div>
  )
}
