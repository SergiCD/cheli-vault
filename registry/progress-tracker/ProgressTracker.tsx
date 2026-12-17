import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { goo, swell } from './goo'

/*
 * Progress tracker: where an order is. The mark is a drop of ink: to reach the
 * next step it shrinks to a bead, its front leaps ahead and its tail lets go
 * late, like honey, and it swells again where it lands. The line fills behind
 * it, every step it crosses takes a knock, and its icon wakes up and does its
 * little thing. At the last one, all of it turns green. Point at another
 * step and the drop already stretches towards it, its tail still at home.
 */

const W = 312
const H = 68
const Y = H / 2
const EDGE = 30
/* the drop whole, a step it has left behind, and the bead it travels as */
const DROP = 27
const LEFT = 20
const BEAD = 9
/** How far the drop reaches towards a step the pointer is on, in pixels. */
const LEAN = 12

export interface TrackerStep {
  title: string
  detail?: string
  /** A 24×24 line icon. Parts with a `wake-…` class move when it is reached. */
  icon: ReactNode
}

interface ProgressTrackerProps {
  steps?: readonly TrackerStep[]
  /** The step it is at, counting from 1. */
  step?: number
  /** Whether pressing a step takes you there. */
  interactive?: boolean
  onStep?: (step: number) => void
}

const ORDER: readonly TrackerStep[] = [
  {
    title: 'Pedido recibido',
    detail: 'Hoy, a las 9:12',
    icon: (
      <g className="wake-hop">
        <path d="M5 8.5h14l-.9 10a2 2 0 0 1-2 1.8H7.9a2 2 0 0 1-2-1.8Z" />
        <path className="wake-handle" d="M8.5 11V7.2a3.5 3.5 0 0 1 7 0V11" />
      </g>
    ),
  },
  {
    title: 'Preparando el paquete',
    detail: 'Sale del almacén a mediodía',
    icon: (
      <g className="wake-press">
        <path d="M5 10v8.5a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8V10" />
        <path d="M10 14.5h4" />
        <path className="wake-flap-left" d="M12 9.8H3.8l1.7-4.3H12" />
        <path className="wake-flap-right" d="M12 9.8h8.2l-1.7-4.3H12" />
      </g>
    ),
  },
  {
    title: 'En camino',
    detail: 'Llega entre las 18:00 y las 19:00',
    icon: (
      <g className="wake-drive">
        <path className="wake-cabin" d="M5 16.8H3.5V7.5A1.5 1.5 0 0 1 5 6h8.5v10.8H9.3M13.5 9.5H17l3.5 3.7v3.6h-1.3" />
        <circle cx="7.2" cy="17.2" r="2.1" />
        <circle cx="17" cy="17.2" r="2.1" />
      </g>
    ),
  },
  {
    title: 'Entregado',
    detail: 'Hoy, a las 18:24',
    icon: (
      <g className="wake-hop">
        <path d="M4 11.2 12 4.2l8 7M6 9.8v8.7a1.8 1.8 0 0 0 1.8 1.8h8.4a1.8 1.8 0 0 0 1.8-1.8V9.8" />
        <path className="wake-tick" d="m9.2 14.2 2.1 2.1 3.7-4.1" />
      </g>
    ),
  },
]

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Pull a spring towards `goal`; true while it still moves. */
function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.002) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < rest && Math.abs(s.speed) < rest * 12) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

export function ProgressTracker({ steps = ORDER, step = 1, interactive = true, onStep }: ProgressTrackerProps) {
  const last = steps.length - 1
  const [at, setAt] = useState(clamp(step - 1, 0, last))
  const [told, setTold] = useState(step)
  // a new step from outside moves it, as a press would
  if (told !== step) {
    setTold(step)
    setAt(clamp(step - 1, 0, last))
  }
  const root = useRef<HTMLDivElement>(null)
  const line = useRef<SVGRectElement>(null)
  const drop = useRef<SVGPathElement>(null)
  const xOf = (i: number) => EDGE + (i * (W - EDGE * 2)) / Math.max(1, last)
  const goal = useRef({ at, last, xOf })

  const m = useRef({
    raf: 0,
    head: spring(xOf(at)),
    tail: spring(xOf(at)),
    /** Per step: how inked it is, its size, and whether the drop has got there. */
    ink: steps.map((_, i) => spring(i <= at ? 1 : 0)),
    pop: steps.map(() => spring(1)),
    /** Per step: how much of the drop is resting there. */
    home: steps.map((_, i) => spring(i === at ? 1 : 0)),
    on: steps.map((_, i) => i <= at),
    /** Which way the drop leans: towards the step under the pointer. */
    lean: 0,
  })

  function paint() {
    const s = m.current
    const { at, last, xOf } = goal.current
    const box = root.current
    if (!box) return
    const gap = (W - EDGE * 2) / Math.max(1, last)
    const one = clamp(1 - Math.abs(s.head.at - s.tail.at) / 24)
    // Whole on the step it rests at, a bead everywhere else. Leaving, the body
    // stays with the tail; arriving, with the front. The other end is only a
    // bead until the two are one again.
    const end = (x: number, leads: boolean) => {
      const i = clamp(Math.round((x - EDGE) / gap), 0, last)
      const body = s.home[i].at * swell(x - xOf(i), gap) * (leads === (i === at) ? 1 : one)
      return { x, r: BEAD + (DROP * s.pop[i].at - BEAD) * body }
    }
    const front = end(s.head.at, true)
    const back = end(s.tail.at, false)
    drop.current?.setAttribute('d', goo(front, back, Y))
    line.current?.setAttribute('width', Math.max(0, s.head.at - EDGE).toFixed(2))
    box.querySelectorAll('.track-ink').forEach((el, i) => {
      el.setAttribute('r', Math.max(0, LEFT * s.ink[i].at * s.pop[i].at).toFixed(2))
    })
    box.querySelectorAll<HTMLElement>('.track-step').forEach((el, i) => {
      // the icon rides on the drop when it overshoots
      const off = s.head.at - xOf(i)
      const ride = i === at ? clamp(off, -9, 9) * swell(off, gap) : 0
      el.style.transform = `translateX(${ride.toFixed(2)}px) scale(${s.pop[i].at.toFixed(4)})`
      el.toggleAttribute('data-on', s.on[i])
      el.toggleAttribute('data-here', i === at && s.on[i])
    })
    box.toggleAttribute('data-done', at === last && s.on[last])
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let before = 0
    const tick = (now: number) => {
      const passed = clamp((now - (before || now - 16)) / 1000, 0.001, 0.04)
      before = now
      const turns = Math.ceil(passed / 0.008)
      let moving = false
      for (let i = 0; i < turns; i++) moving = advance(passed / turns, still)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function advance(dt: number, still: boolean) {
    const s = m.current
    const { at, xOf } = goal.current
    const x = xOf(at)
    const run = (p: Spring, to: number, stiff: number, drag: number, rest?: number) => {
      if (!still) return pull(p, to, stiff, drag, dt, rest)
      p.at = to
      p.speed = 0
      return false
    }
    let moving = run(s.head, x + s.lean * LEAN, s.lean ? 260 : 150, s.lean ? 16 : 14.5, 0.04)
    // the tail is held a moment, then snaps after the front; leaning, it stays home
    const hold = clamp(1 - (Math.abs(s.head.at - s.tail.at) - 30) / 60)
    moving = run(s.tail, s.lean ? x : s.head.at, 210 - hold * 130, 21, 0.04) || moving
    for (let i = 0; i < s.on.length; i++) {
      // the first step never goes out, however far the drop bounces back
      const reached = i === 0 || s.head.at > xOf(i) - 22
      if (reached !== s.on[i]) {
        s.on[i] = reached
        // the knock, harder the faster it comes through
        if (!still) s.pop[i].speed += (reached ? 1 : -0.6) * clamp(Math.abs(s.head.speed) / 130, 1.2, 4.2)
      }
      moving = run(s.ink[i], s.on[i] ? 1 : 0, 420, 27) || moving
      moving = run(s.pop[i], 1, 300, 11) || moving
      moving = run(s.home[i], i === at ? 1 : 0, 240, 22) || moving
    }
    return moving
  }

  useLayoutEffect(() => {
    goal.current = { at, last, xOf }
    paint()
    wake()
    // both read everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, last])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  /** Towards step `i`, or back home with null. */
  const lean = (i: number | null) => {
    m.current.lean = i === null ? 0 : Math.sign(i - goal.current.at)
    wake()
  }

  const go = (to: number) => {
    const next = clamp(to, 0, last)
    m.current.lean = 0
    if (next === at) return
    setAt(next)
    onStep?.(next + 1)
  }

  return (
    <div
      ref={root}
      className="track"
      style={{ width: W }}
      onKeyDown={(event) => {
        const move = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: last }[event.key]
        if (!interactive || move === undefined) return
        event.preventDefault()
        const to = clamp(move, 0, last)
        go(to)
        root.current?.querySelectorAll<HTMLElement>('.track-step')[to].focus()
      }}
    >
      {/* every message on the same spot: past ones leave up, the next wait below */}
      <div className="track-words" aria-hidden="true">
        {steps.map((item, i) => (
          <p key={item.title} data-state={i === at ? 'here' : i < at ? 'past' : 'next'}>
            <strong>{item.title}</strong>
            <span>{item.detail}</span>
          </p>
        ))}
      </div>
      <div className="track-rail" style={{ height: H }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <g className="track-bed">
            <rect x={EDGE} y={Y - 5} width={W - EDGE * 2} height="10" />
            {steps.map((item, i) => (
              <circle key={item.title} cx={xOf(i)} cy={Y} r={LEFT} />
            ))}
          </g>
          <rect ref={line} className="track-fill" x={EDGE} y={Y - 5} width="0" height="10" />
          {steps.map((item, i) => (
            <circle
              key={item.title}
              className="track-fill track-ink"
              style={{ transitionDelay: `${(last - i) * 80}ms` }}
              cx={xOf(i)}
              cy={Y}
              r="0"
            />
          ))}
          <path ref={drop} className="track-fill" />
        </svg>
        <ol>
          {steps.map((item, i) => (
            <li key={item.title} style={{ left: xOf(i), top: Y }}>
              <button
                type="button"
                className="track-step"
                aria-label={`${i + 1} de ${steps.length}: ${item.title}`}
                aria-current={i === at ? 'step' : undefined}
                disabled={!interactive}
                onClick={() => go(i)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && lean(i)}
                onPointerLeave={() => lean(null)}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                  {item.icon}
                </svg>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <span className="track-sr" aria-live="polite">
        {steps[at].title}. {steps[at].detail}
      </span>
    </div>
  )
}
