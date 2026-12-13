import { type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { bandPath, leftOf, restAfter } from './band'

/*
 * Elastic compare: two versions of a picture with a rubber band between them.
 * Take the band anywhere and it bows from your hand, its ends catching up;
 * let go and it twangs straight. Throw it and it runs to the edge, sweeping
 * the labels out of the frame on its way.
 */

interface ElasticCompareProps {
  /** The picture on the left. */
  before?: string
  /** The picture on the right, the same size. */
  after?: string
  /** What each side is called. */
  tags?: readonly [string, string]
  /** Show the names on the picture. */
  labels?: boolean
  /** Where the band starts, from 0, all the way left, to 100. */
  start?: number
  /** How long the band wobbles: 0 stops dead, 100 keeps twanging. */
  bounce?: number
  /** Radius of the corners, in pixels. */
  corner?: number
  onChange?: (value: number) => void
}

interface Spring {
  at: number
  speed: number
}

function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.05) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) > rest || Math.abs(s.speed) > rest * 20) return true
  s.at = goal
  s.speed = 0
  return false
}

const limit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export function ElasticCompare({
  before,
  after,
  tags = ['Antes', 'Después'],
  labels = true,
  start = 50,
  bounce = 50,
  corner = 28,
  onChange,
}: ElasticCompareProps) {
  const [value, setValue] = useState(() => limit(start, 0, 100))
  const root = useRef<HTMLDivElement>(null)
  const left = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPathElement>(null)
  const handle = useRef<HTMLSpanElement>(null)
  const names = useRef<(HTMLSpanElement | null)[]>([])
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    w: 0,
    h: 0,
    /** Where the band is going, as a share of the width. */
    goal: value / 100,
    hand: { at: 0, speed: 0 } as Spring,
    ends: { at: 0, speed: 0 } as Spring,
    grip: { at: 0, speed: 0 } as Spring,
    /** How hard the handle is squeezed, 0 to 1. */
    squeeze: { at: 0, speed: 0 } as Spring,
    held: null as null | { x: number; y: number; off: number; fast: number; time: number },
    gripTo: 0.5,
  })

  function paint() {
    const s = m.current
    if (!s.w) return
    const band = { ends: s.ends.at, hand: s.hand.at, grip: s.grip.at, height: s.h }
    left.current?.style.setProperty('clip-path', `path('${leftOf(band)}')`)
    line.current?.setAttribute('d', bandPath(band))
    if (handle.current) {
      // at the very edge the handle stays inside, so it can be taken back
      const x = limit(s.hand.at, 13, s.w - 13)
      const thin = limit(Math.abs(s.hand.speed) / 2600, 0, 0.4)
      const wide = 1 + s.squeeze.at * 0.3 + thin
      handle.current.style.transform = `translate(${x.toFixed(2)}px, ${s.grip.at.toFixed(2)}px) translate(-50%, -50%) scale(${wide.toFixed(3)}, ${(1 - thin * 0.5 - s.squeeze.at * 0.12).toFixed(3)})`
    }
    // the band pushes each name out of the frame
    names.current.forEach((el, side) => {
      if (!el) return
      const wide = el.offsetWidth + 12
      const room = side === 0 ? s.ends.at - 10 : s.w - s.ends.at - 10
      const out = limit(wide - room, 0, wide + 6)
      el.style.transform = `translateX(${(side === 0 ? -out : out).toFixed(2)}px)`
    })
  }

  /** One step; true while anything moves. */
  function advance(dt: number) {
    const s = m.current
    const loose = 1 - set.current.bounce / 100
    const to = s.held ? limit(s.held.x, 0, s.w) : s.goal * s.w
    const hand = s.held ? pull(s.hand, to, 1500, 70, dt) : pull(s.hand, to, 150, 17 + loose * 8, dt)
    // the ends are dragged along by the hand, and swing past it
    const ends = pull(s.ends, s.hand.at, 260, 6 + loose * 24, dt)
    const grip = pull(
      s.grip,
      s.held ? limit(s.held.y, 34, s.h - 34) : s.gripTo * s.h,
      s.held ? 900 : 120,
      s.held ? 55 : 20,
      dt,
    )
    const squeeze = pull(s.squeeze, s.held ? 1 : 0, 420, 22, dt, 0.002)
    return hand || ends || grip || squeeze
  }

  function wake() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const x = s.held ? limit(s.held.x, 0, s.w) : s.goal * s.w
      s.hand = { at: x, speed: 0 }
      s.ends = { at: x, speed: 0 }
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
        const dt = Math.min(time, 1 / 240)
        moving = advance(dt)
        time -= dt
      }
      paint()
      s.raf = moving || s.held ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Settle on a share of the width, 0 to 1. */
  function settle(share: number) {
    const goal = limit(share, 0, 1)
    m.current.goal = goal
    const next = Math.round(goal * 100)
    if (next !== value) {
      setValue(next)
      onChange?.(next)
    }
    wake()
  }

  useLayoutEffect(() => {
    set.current = { bounce }
  }, [bounce])

  useLayoutEffect(() => {
    const box = root.current
    const s = m.current
    if (!box) return
    const fit = () => {
      s.w = box.clientWidth
      s.h = box.clientHeight
      const x = s.goal * s.w
      s.hand = { at: x, speed: 0 }
      s.ends = { at: x, speed: 0 }
      s.grip = { at: s.gripTo * s.h, speed: 0 }
      paint()
    }
    fit()
    const watch = new ResizeObserver(() => {
      if (box.clientWidth !== s.w || box.clientHeight !== s.h) fit()
    })
    watch.observe(box)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  // a name that comes back must be pushed to where the band already is
  useEffect(() => {
    if (labels) paint()
  }, [labels, tags])

  const place = (event: PointerEvent) => {
    const box = root.current?.getBoundingClientRect()
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (event.button !== 0 || s.held) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const { x, y } = place(event)
    // near the band you take it as it is; further away it comes to you
    const off = Math.abs(x - s.hand.at) < 24 ? s.hand.at - x : 0
    s.held = { x: x + off, y, off, fast: 0, time: event.timeStamp }
    wake()
  }

  const onPointerMove = (event: PointerEvent) => {
    const s = m.current
    if (!s.held) return
    const { x, y } = place(event)
    const dt = Math.max(1, event.timeStamp - s.held.time)
    const to = x + s.held.off
    s.held.fast += ((to - s.held.x) / dt - s.held.fast) * 0.55
    s.held.x = to
    s.held.y = y
    s.held.time = event.timeStamp
    wake()
  }

  const onPointerUp = (event: PointerEvent) => {
    const s = m.current
    const { held } = s
    if (!held) return
    s.held = null
    s.gripTo = limit(held.y / s.h, 0.15, 0.85)
    const speed = event.timeStamp - held.time < 70 && event.type === 'pointerup' ? held.fast : 0
    settle(restAfter(held.x, speed, s.w) / s.w)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.2 : 0.05
    const { goal } = m.current
    const to = {
      ArrowLeft: goal - step,
      ArrowDown: goal - step,
      ArrowRight: goal + step,
      ArrowUp: goal + step,
      PageDown: goal - 0.2,
      PageUp: goal + 0.2,
      Home: 0,
      End: 1,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    settle(to)
  }

  return (
    <div
      ref={root}
      className="band"
      style={{ borderRadius: corner }}
      role="slider"
      tabIndex={0}
      aria-label={`Comparar ${tags[0]} y ${tags[1]}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value} % ${tags[0]}, ${100 - value} % ${tags[1]}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <div className="band-side" data-side="after">
        {after && <img src={after} alt="" draggable={false} />}
      </div>
      <div ref={left} className="band-side" data-side="before">
        {before && <img src={before} alt="" draggable={false} />}
      </div>
      <svg className="band-line" aria-hidden="true">
        <path ref={line} />
      </svg>
      {labels &&
        tags.map((tag, side) => (
          <span
            key={side}
            ref={(el) => {
              names.current[side] = el
            }}
            className="band-tag"
            data-side={side === 0 ? 'before' : 'after'}
            aria-hidden="true"
          >
            {tag}
          </span>
        ))}
      <span ref={handle} className="band-handle" aria-hidden="true" />
    </div>
  )
}
