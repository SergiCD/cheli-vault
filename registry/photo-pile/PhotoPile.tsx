import { type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CARD, clearOf, leanOf, restOf, turnOver } from './pile'

/*
 * Photo pile: prints dropped on top of each other, each one crooked in its own
 * way. Press the top one, or drag it and let it go with a flick: it flies off
 * to the side, turns round and slides back in under the rest, which get a
 * nudge and step up. Held, it swings from the point you took it by.
 */

export interface PilePhoto {
  title: string
  /** The picture. Without one, the print is a plain grey. */
  src?: string
}

interface PhotoPileProps {
  photos?: readonly PilePhoto[]
  /** Turn the prints over by itself. */
  auto?: boolean
  /** Seconds between prints, with `auto` on. */
  every?: number
  /** How loose the prints are: 0 lands flat, 100 wobbles. */
  bounce?: number
  /** Called with the print that comes to the top, counting from 0. */
  onChange?: (index: number) => void
}

const BLANKS: readonly PilePhoto[] = [{ title: 'Uno' }, { title: 'Dos' }, { title: 'Tres' }, { title: 'Cuatro' }]

interface Spring {
  at: number
  speed: number
}

function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest: number) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) > rest || Math.abs(s.speed) > rest * 12) return true
  s.at = goal
  s.speed = 0
  return false
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function PhotoPile({ photos = BLANKS, auto = false, every = 4, bounce = 50, onChange }: PhotoPileProps) {
  const [order, setOrder] = useState(() => photos.map((_, i) => i))
  const root = useRef<HTMLDivElement>(null)
  const prints = useRef<(HTMLButtonElement | null)[]>([])
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    order: photos.map((_, i) => i),
    all: photos.map((_, i) => {
      const pose = restOf(i, leanOf(i))
      const spring = (at: number): Spring => ({ at, speed: 0 })
      return {
        x: spring(pose.x),
        y: spring(pose.y),
        turn: spring(pose.turn),
        scale: spring(pose.scale),
        /** Set while it flies off, over or `under` the rest, until it clears the pile. */
        off: null as null | { x: number; y: number; turn: number; under: boolean },
      }
    }),
    /** A pointer over the pile spreads it. */
    over: false,
    open: { at: 0, speed: 0 } as Spring,
    held: null as null | {
      i: number
      x0: number
      y0: number
      dx: number
      dy: number
      /** Which way it swings: taken by the top it hangs, by the bottom it tips. */
      grip: number
      vx: number
      vy: number
      time: number
      moved: boolean
    },
    /** The press already turned a print, so the click that follows must not. */
    pressed: false,
  })

  function paint() {
    const s = m.current
    s.all.forEach((c, i) => {
      const el = prints.current[i]
      if (!el) return
      const depth = s.order.indexOf(i)
      el.style.transform = `translate(${c.x.at.toFixed(2)}px, ${c.y.at.toFixed(2)}px) rotate(${c.turn.at.toFixed(2)}deg) scale(${c.scale.at.toFixed(4)})`
      // one in the air changes place once it is clear; the rest go by theirs
      el.style.zIndex = String(c.off?.under ? 0 : c.off || s.held?.i === i ? 100 : 50 - depth)
    })
  }

  /** One step of every print; true while anything moves. */
  function advance(dt: number) {
    const s = m.current
    // 50 settles with one small overshoot
    const drag = 34 - set.current.bounce * 0.2
    let moving = pull(s.open, s.over && !s.held ? 1 : 0, 170, 20, dt, 0.002)
    s.all.forEach((c, i) => {
      const { held } = s
      if (held?.i === i) {
        // the hand: it keeps up, and swings behind
        pull(c.x, held.dx, 900, 46, dt, 0.05)
        pull(c.y, held.dy, 900, 46, dt, 0.05)
        pull(c.turn, held.grip * Math.max(-16, Math.min(16, held.dx * 0.05 + c.x.speed * 0.011)), 190, 15, dt, 0.02)
        pull(c.scale, held.moved ? 1.04 : 0.97, 420, 24, dt, 0.0005)
        moving = true
        return
      }
      if (c.off) {
        pull(c.x, c.off.x * 1.18, 120, 15, dt, 0.05)
        pull(c.y, c.off.y * 1.18, 120, 15, dt, 0.05)
        pull(c.turn, c.off.turn, 90, 14, dt, 0.02)
        pull(c.scale, 1.03, 200, 22, dt, 0.0005)
        moving = true
        // clear of the pile: from here it takes its new place
        if (Math.hypot(c.x.at, c.y.at) >= Math.hypot(c.off.x, c.off.y)) {
          const side = Math.sign(c.off.x) || 1
          c.off = null
          // it knocks the others as it comes back
          s.all.forEach((other, j) => {
            if (j === i) return
            other.turn.speed -= side * 34
            other.x.speed -= side * 70
          })
        }
        return
      }
      const goal = restOf(s.order.indexOf(i), leanOf(i), s.open.at)
      if (pull(c.x, goal.x, 210, drag, dt, 0.05)) moving = true
      if (pull(c.y, goal.y, 210, drag, dt, 0.05)) moving = true
      if (pull(c.turn, goal.turn, 190, drag * 0.8, dt, 0.02)) moving = true
      if (pull(c.scale, goal.scale, 260, drag, dt, 0.0005)) moving = true
    })
    return moving
  }

  function wake() {
    const s = m.current
    if (still()) {
      // no flight: every print is already where it belongs, except in the hand
      s.all.forEach((c, i) => {
        const goal = restOf(s.order.indexOf(i), leanOf(i))
        c.off = null
        c.x = { at: s.held?.i === i ? s.held.dx : goal.x, speed: 0 }
        c.y = { at: s.held?.i === i ? s.held.dy : goal.y, speed: 0 }
        c.turn = { at: goal.turn, speed: 0 }
        c.scale = { at: goal.scale, speed: 0 }
      })
      paint()
      return
    }
    if (s.raf) return
    s.last = performance.now()
    const tick = (now: number) => {
      let left = Math.min(0.05, (now - s.last) / 1000)
      s.last = now
      let moving = true
      while (left > 0) {
        const dt = Math.min(left, 1 / 120)
        moving = advance(dt)
        left -= dt
      }
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Send the top print under the rest, going (dx, dy); or bring the last one up. */
  function turn(way: 1 | -1 = 1, dx?: number, dy = 0) {
    const s = m.current
    if (s.order.length < 2) return
    const i = way === 1 ? s.order[0] : s.order[s.order.length - 1]
    const c = s.all[i]
    const to = clearOf(dx ?? (leanOf(i) < 0 ? -1 : 1), dy)
    c.off = { ...to, turn: Math.sign(to.x || 1) * 15, under: way === -1 }
    s.order = turnOver(s.order, way)
    const inside = root.current?.contains(document.activeElement)
    setOrder(s.order)
    if (inside) prints.current[s.order[0]]?.focus({ preventScroll: true })
    onChange?.(s.order[0])
    wake()
  }

  useLayoutEffect(() => {
    set.current = { bounce }
  }, [bounce])

  useLayoutEffect(() => {
    paint()
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the prints once
  }, [])

  // the timer waits while a hand is on the pile or the page is hidden
  const next = useRef(turn)
  useEffect(() => {
    next.current = turn
  })
  useEffect(() => {
    if (!auto) return
    const timer = window.setInterval(() => {
      const s = m.current
      if (!s.over && !s.held && !document.hidden && !root.current?.contains(document.activeElement)) next.current()
    }, every * 1000)
    return () => window.clearInterval(timer)
  }, [auto, every])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, i: number) => {
    const s = m.current
    s.pressed = false
    if (event.button !== 0 || s.held || i !== s.order[0]) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const box = event.currentTarget.getBoundingClientRect()
    const high = (event.clientY - box.top) / box.height - 0.5
    const c = s.all[i]
    s.held = {
      i,
      // taken where it is, even half way home
      x0: event.clientX - c.x.at,
      y0: event.clientY - c.y.at,
      dx: c.x.at,
      dy: c.y.at,
      grip: high > 0 ? -1 : 1,
      vx: 0,
      vy: 0,
      time: event.timeStamp,
      moved: false,
    }
    wake()
  }

  const onPointerMove = (event: PointerEvent) => {
    const { held } = m.current
    if (!held) return
    const [dx, dy] = [event.clientX - held.x0, event.clientY - held.y0]
    const dt = Math.max(1, event.timeStamp - held.time)
    held.vx += ((dx - held.dx) / dt - held.vx) * 0.5
    held.vy += ((dy - held.dy) / dt - held.vy) * 0.5
    held.dx = dx
    held.dy = dy
    held.time = event.timeStamp
    if (Math.hypot(dx, dy) > 5) held.moved = true
    wake()
  }

  const onPointerUp = (event: PointerEvent) => {
    const s = m.current
    const { held } = s
    if (!held) return
    s.held = null
    s.pressed = true
    // a hand that stopped before letting go is not throwing
    const fresh = event.timeStamp - held.time < 70
    const [vx, vy] = fresh ? [held.vx, held.vy] : [0, 0]
    const thrown = Math.hypot(vx, vy) > 0.45
    const far = Math.hypot(held.dx, held.dy) > CARD.w * 0.42
    if (event.type === 'pointercancel') wake()
    else if (!held.moved) turn()
    else if (thrown) turn(1, vx, vy)
    else if (far) turn(1, held.dx, held.dy)
    else wake()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!way) return
    event.preventDefault()
    turn(way as 1 | -1)
  }

  const hover = (over: boolean) => {
    m.current.over = over
    wake()
  }

  return (
    <div
      ref={root}
      className="pile"
      role="group"
      aria-label="Montón de fotos"
      onPointerEnter={(event) => event.pointerType === 'mouse' && hover(true)}
      onPointerLeave={() => hover(false)}
      onKeyDown={onKeyDown}
    >
      {photos.map((photo, i) => {
        const top = order[0] === i
        return (
          <button
            key={i}
            ref={(el) => {
              prints.current[i] = el
            }}
            type="button"
            className="pile-print"
            data-top={top || undefined}
            tabIndex={top ? 0 : -1}
            aria-hidden={!top}
            aria-label={`${photo.title}. Pasar a la siguiente foto`}
            onPointerDown={(event) => onPointerDown(event, i)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={() => {
              // a press was dealt with on the way up; this is the keyboard
              if (m.current.pressed) m.current.pressed = false
              else if (top) turn()
            }}
          >
            {photo.src ? (
              <img src={photo.src} alt="" draggable={false} />
            ) : (
              <span className="pile-blank" style={{ opacity: 0.55 + (i % 4) * 0.15 }} />
            )}
            <span className="pile-title">{photo.title}</span>
          </button>
        )
      })}
      <p className="pile-live" aria-live="polite">
        {photos[order[0]]?.title}, {order[0] + 1} de {photos.length}
      </p>
    </div>
  )
}
