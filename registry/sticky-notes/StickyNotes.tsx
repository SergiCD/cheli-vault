import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { pull, slide, type Spring, tilt, turn, unturn } from './paper'

/*
 * Sticky notes: paper notes on a board. Held, a note lifts and hangs from the
 * finger, and its loose end trails behind as it moves. Let go fast and it
 * slides, slows down and bounces softly off the edge, then swings back to rest.
 */

const W = 320
const H = 270
const SIZE = 112
const HALF = SIZE / 2
/** How far a note may hang over the edge of the board. */
const OVER = 10
/** Each note's own resting tilt, in degrees. */
const REST = [-4, 3, -1.5, 2.5, -3]
const START = [
  { x: 0.32, y: 0.4 },
  { x: 0.66, y: 0.36 },
  { x: 0.5, y: 0.68 },
  { x: 0.25, y: 0.72 },
  { x: 0.74, y: 0.7 },
]

export interface Note {
  text: string
}

interface StickyNotesProps {
  /** Up to five. */
  notes: readonly Note[]
  /** How much a held note hangs and swings, 0 to 100. */
  swing?: number
  /** Papers in pale chart hues instead of off-whites. */
  color?: 'Grises' | 'Color'
}

interface Paper {
  x: number
  y: number
  /** How fast it slides once let go, in pixels a second. */
  vx: number
  vy: number
  angle: Spring
  lift: Spring
  rest: number
}

export function StickyNotes({ notes, swing = 60, color = 'Color' }: StickyNotesProps) {
  const list = notes.slice(0, 5)
  /** Which note is on top of which: the last is on top. */
  const [order, setOrder] = useState(() => list.map((_, i) => i))
  const [held, setHeld] = useState<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const set = useRef({ swing })
  const m = useRef({
    raf: 0,
    last: 0,
    papers: list.map((_, i): Paper => ({
      x: START[i].x * W,
      y: START[i].y * H,
      vx: 0,
      vy: 0,
      angle: { at: REST[i], speed: 0 },
      lift: { at: 0, speed: 0 },
      rest: REST[i],
    })),
    held: null as number | null,
    /** Where the held note is held, in its own frame, in pixels from its centre. */
    grab: { x: 0, y: 0 },
    /** The pointer, on the board. */
    pointer: { x: 0, y: 0 },
    /** How fast the pointer moves, smoothed, in pixels a second. */
    speed: { x: 0, y: 0 },
    moved: 0,
    stamp: 0,
  })

  const fit = (x: number, y: number) => ({
    x: Math.max(HALF - OVER, Math.min(W - HALF + OVER, x)),
    y: Math.max(HALF - OVER, Math.min(H - HALF + OVER, y)),
  })

  function paint() {
    const s = m.current
    if (!board.current) return
    const els = board.current.querySelectorAll<HTMLElement>('.note')
    s.papers.forEach((p, i) => {
      els[i].style.transform =
        `translate(${(p.x - HALF).toFixed(2)}px, ${(p.y - HALF).toFixed(2)}px) ` +
        `rotate(${p.angle.at.toFixed(3)}deg) scale(${(1 + p.lift.at * 0.05).toFixed(4)})`
      els[i].style.setProperty('--lift', p.lift.at.toFixed(3))
    })
  }

  function advance(dt: number) {
    const s = m.current
    let moving = s.held !== null
    s.papers.forEach((p, i) => {
      if (i === s.held) {
        // the pointer stops sending moves when it rests: let its speed die out
        s.speed.x *= Math.exp(-9 * dt)
        s.speed.y *= Math.exp(-9 * dt)
        const grab = { x: s.grab.x / HALF, y: s.grab.y / HALF }
        if (pull(p.angle, p.rest + tilt(grab, s.speed.x, set.current.swing), dt, 170, 9)) moving = true
        // keep the held point under the finger while the note turns around it
        const arm = turn(s.grab.x, s.grab.y, p.angle.at)
        const at = fit(s.pointer.x - arm.x, s.pointer.y - arm.y)
        p.x = at.x
        p.y = at.y
      } else {
        const x = slide(p.x, p.vx, HALF - OVER, W - HALF + OVER, dt)
        const y = slide(p.y, p.vy, HALF - OVER, H - HALF + OVER, dt)
        p.x = x.at
        p.vx = x.speed
        p.y = y.at
        p.vy = y.speed
        if (p.vx || p.vy) moving = true
        // a sliding note turns a little with its slide
        if (pull(p.angle, p.rest + (p.vx * 0.006 * set.current.swing) / 100, dt, 170, 9)) moving = true
      }
      if (pull(p.lift, i === s.held ? 1 : 0, dt, 520, 26)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.papers.forEach((p, i) => {
        if (i === s.held) {
          const at = fit(s.pointer.x - s.grab.x, s.pointer.y - s.grab.y)
          p.x = at.x
          p.y = at.y
        }
        p.vx = p.vy = 0
        p.angle = { at: p.rest, speed: 0 }
        p.lift = { at: i === s.held ? 1 : 0, speed: 0 }
      })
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

  const raise = (i: number) => setOrder((was) => [...was.filter((j) => j !== i), i])

  /** Where the pointer is on the board. */
  const spot = (event: PointerEvent) => {
    const box = board.current!.getBoundingClientRect()
    return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H }
  }

  const grab = (event: PointerEvent<HTMLDivElement>, i: number) => {
    if (event.button !== 0) return
    const s = m.current
    const p = s.papers[i]
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // a simulated pointer has nothing to capture
    }
    s.pointer = spot(event)
    s.grab = unturn(s.pointer.x - p.x, s.pointer.y - p.y, p.angle.at)
    s.speed = { x: 0, y: 0 }
    s.moved = 0
    s.stamp = event.timeStamp
    s.held = i
    p.vx = p.vy = 0
    setHeld(i)
    raise(i)
    run()
  }

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (s.held === null) return
    const to = spot(event)
    const dt = Math.max(0.004, (event.timeStamp - s.stamp) / 1000)
    s.moved += Math.hypot(to.x - s.pointer.x, to.y - s.pointer.y)
    s.speed.x += ((to.x - s.pointer.x) / dt - s.speed.x) * 0.4
    s.speed.y += ((to.y - s.pointer.y) / dt - s.speed.y) * 0.4
    s.pointer = to
    s.stamp = event.timeStamp
    run()
  }

  const drop = () => {
    const s = m.current
    if (s.held === null) return
    const p = s.papers[s.held]
    const fling = Math.min(1, 1600 / (Math.hypot(s.speed.x, s.speed.y) || 1))
    // let go while still: it was a tap, so it gives a little shake
    if (s.moved < 4) p.angle.speed += 140
    else {
      p.vx = s.speed.x * fling
      p.vy = s.speed.y * fling
    }
    s.held = null
    setHeld(null)
    run()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>, i: number) => {
    const p = m.current.papers[i]
    const step = { ArrowRight: [16, 0], ArrowLeft: [-16, 0], ArrowDown: [0, 16], ArrowUp: [0, -16] }[event.key]
    if (step) {
      const at = fit(p.x + step[0], p.y + step[1])
      p.x = at.x
      p.y = at.y
      p.angle.speed += step[0] * 4
    } else if (event.key === 'Enter' || event.key === ' ') {
      raise(i)
      p.angle.speed += 140
    } else return
    event.preventDefault()
    run()
  }

  useLayoutEffect(() => {
    set.current = { swing }
  }, [swing])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- places the notes once
  }, [])

  return (
    <div
      ref={board}
      className="notes"
      role="group"
      aria-label="Notas. Arrástralas o muévelas con las flechas."
      data-color={color === 'Color' || undefined}
      style={{ width: W, height: H }}
    >
      {list.map((note, i) => (
        <div
          key={note.text}
          className="note"
          role="button"
          tabIndex={0}
          aria-roledescription="nota"
          data-held={held === i || undefined}
          data-hue={i + 1}
          style={{ width: SIZE, height: SIZE, zIndex: order.indexOf(i) + 1 }}
          onPointerDown={(event) => grab(event, i)}
          onPointerMove={drag}
          onPointerUp={drop}
          onPointerCancel={drop}
          onKeyDown={(event) => onKeyDown(event, i)}
        >
          <p>{note.text}</p>
        </div>
      ))}
    </div>
  )
}
