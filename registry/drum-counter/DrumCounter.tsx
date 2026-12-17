import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { drumsFor, holdPace, shorten, standAt } from './drum'

/*
 * Drum counter: a number printed on drums, like the mileage of an old car,
 * between a minus and a plus. Press, or hold to speed up. Or put a finger on
 * any digit and roll its drum: the tens count in tens, the hundreds in
 * hundreds, and the rest carry. The whole thing rocks when you push a button,
 * and resting on one it already leans that way, the next digit peeking in.
 */

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
/** Angle between two digits, and how far a finger moves to roll one past. */
const FACE = 36
const REACH = 44
/** How much of the next digit peeks in when the pointer rests on a button, in faces. */
const PEEK = 0.16

interface DrumCounterProps {
  /** The number it starts on. */
  start?: number
  min?: number
  max?: number
  /** How much a drum rocks when it stops, 0 to 100. */
  bounce?: number
  /** How much later each drum starts than the one to its right, in ms. */
  stagger?: number
  /** How much a drum blurs at speed, 0 to 100. */
  blur?: number
  /** Radius of the corners, in pixels. */
  corner?: number
  label?: string
  onChange?: (value: number) => void
}

interface Spring {
  at: number
  speed: number
}

function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.002) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) > rest || Math.abs(s.speed) > rest * 15) return true
  s.at = goal
  s.speed = 0
  return false
}

export function DrumCounter({
  start = 95,
  min = 0,
  max = 9999,
  bounce = 45,
  stagger = 45,
  blur = 40,
  corner = 22,
  label = 'Cantidad',
  onChange,
}: DrumCounterProps) {
  const [value, setValue] = useState(() => Math.min(max, Math.max(min, Math.round(start))))
  const places = drumsFor(max)
  const root = useRef<HTMLDivElement>(null)
  const drums = useRef<(HTMLSpanElement | null)[]>([])
  const set = useRef({ bounce, stagger, blur, min, max, onChange })
  const m = useRef({
    raf: 0,
    last: 0,
    value,
    all: Array.from({ length: places }, (_, place) => ({
      at: standAt(value, place),
      speed: 0,
      goal: standAt(value, place),
      /** Time left before it notices that its goal changed. */
      wait: 0,
      shown: standAt(value, place),
    })),
    /** The case, rocking when a button is pushed. */
    rock: { at: 0, speed: 0 } as Spring,
    held: null as null | { place: number; y: number; from: number; at: number; speed: number; time: number },
    /** A held button: its timer, and whether the press already counted. */
    timer: 0,
    pressed: false,
    /** The pointer rests on a button: the last drum shows a sliver of the next digit. */
    lean: 0 as -1 | 0 | 1,
  })

  function paint() {
    const s = m.current
    s.all.forEach((drum, place) => {
      const el = drums.current[place]
      if (!el) return
      el.style.transform = `translateZ(-70px) rotateX(${((drum.at % 10) * FACE).toFixed(2)}deg)`
      const haze = (Math.min(1, Math.abs(drum.speed) / 45) * set.current.blur) / 18
      const lens = el.parentElement
      if (lens) lens.style.filter = haze > 0.25 ? `blur(${haze.toFixed(2)}px)` : ''
    })
    if (root.current) root.current.style.transform = s.rock.at ? `rotate(${s.rock.at.toFixed(3)}deg)` : ''
  }

  /** One step; true while anything moves. */
  function advance(dt: number) {
    const s = m.current
    // a fast, heavy wheel: 0 stops on its digit, 100 rocks over it
    const drag = 34 - set.current.bounce * 0.24
    let moving = pull(s.rock, s.lean * 0.6, 320, 13, dt)
    s.all.forEach((drum, place) => {
      if (s.held?.place === place) {
        pull(drum, s.held.at, 2200, 88, dt)
        moving = true
        return
      }
      if (drum.wait > 0) {
        drum.wait -= dt * 1000
        moving = true
        if (drum.wait > 0) return
      }
      if (drum.goal !== drum.shown) {
        drum.shown = drum.goal
        drum.at = shorten(drum.at, drum.goal)
      }
      const room = s.value + s.lean >= set.current.min && s.value + s.lean <= set.current.max
      const peek = place === 0 && room && drum.goal === drum.shown ? s.lean * PEEK : 0
      if (pull(drum, drum.goal + peek, 300, drag, dt)) moving = true
    })
    return moving
  }

  function wake() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const drum of s.all) Object.assign(drum, { at: drum.goal, speed: 0, wait: 0, shown: drum.goal })
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      // the first frame has nothing to measure from
      let time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 120
      s.last = now
      let moving = true
      while (time > 0) {
        const dt = Math.min(time, 1 / 240)
        moving = advance(dt)
        time -= dt
      }
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Change the number; false if it was already at its end. */
  function go(to: number, instant = false) {
    const s = m.current
    const { min, max, stagger, onChange } = set.current
    const next = Math.min(max, Math.max(min, to))
    const changed = next !== s.value
    s.value = next
    s.all.forEach((drum, place) => {
      const goal = standAt(next, place)
      const turns = goal - drum.goal
      if (turns === 0) return
      // it ends on the digit it already shows: no reason to go all the way round
      if (turns % 10 === 0 && s.held?.place !== place) {
        drum.at += turns
        drum.goal = goal
        drum.shown += turns
        return
      }
      // one already waiting keeps its turn, so a held button does not starve it
      if (drum.goal === drum.shown && !instant) drum.wait = place * stagger
      drum.goal = goal
    })
    if (changed) {
      setValue(next)
      onChange?.(next)
    }
    wake()
    return changed
  }

  /** A step from a button: the case rocks to that side, and harder at the end. */
  function step(by: 1 | -1) {
    const s = m.current
    const moved = go(s.value + by)
    s.rock.speed += by * (moved ? 16 : 46)
    if (!moved) s.all[0].speed += by * 9
    wake()
    return moved
  }

  useLayoutEffect(() => {
    set.current = { bounce, stagger, blur, min, max, onChange }
  }, [bounce, stagger, blur, min, max, onChange])

  useLayoutEffect(() => {
    paint()
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      window.clearTimeout(s.timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the drums once
  }, [])

  // a button let go outside the window must not keep counting
  useEffect(() => {
    const stop = () => window.clearTimeout(m.current.timer)
    window.addEventListener('pointerup', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('blur', stop)
    }
  }, [])

  const press = (event: PointerEvent, by: 1 | -1) => {
    if (event.button !== 0) return
    const s = m.current
    s.pressed = true
    window.clearTimeout(s.timer)
    const again = (steps: number) => {
      if (step(by)) s.timer = window.setTimeout(() => again(steps + 1), holdPace(steps))
    }
    again(0)
  }

  const letGo = () => window.clearTimeout(m.current.timer)

  /** Resting on a button, the case leans that way and the next digit peeks in. */
  const lean = (by: -1 | 0 | 1) => {
    m.current.lean = by
    wake()
  }

  const click = (by: 1 | -1) => {
    // the press already counted on its way down; this is the keyboard
    if (m.current.pressed) m.current.pressed = false
    else step(by)
  }

  const take = (event: PointerEvent<HTMLElement>, place: number) => {
    const s = m.current
    if (event.button !== 0 || s.held) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const drum = s.all[place]
    drum.wait = 0
    drum.shown = drum.goal
    s.held = { place, y: event.clientY, from: s.value, at: drum.at, speed: 0, time: event.timeStamp }
    wake()
  }

  const roll = (event: PointerEvent) => {
    const s = m.current
    const { held } = s
    if (!held) return
    const unit = 10 ** held.place
    const faces = (held.y - event.clientY) / REACH
    const base = standAt(held.from, held.place)
    // past either end the drum gives a little, and no more
    const low = standAt(set.current.min, held.place)
    const high = standAt(set.current.max, held.place)
    const free = base + faces
    const at =
      free < low ? low - 0.35 * Math.tanh(low - free) : free > high ? high + 0.35 * Math.tanh(free - high) : free
    const dt = Math.max(1, event.timeStamp - held.time)
    held.speed += ((at - held.at) / dt - held.speed) * 0.5
    held.at = at
    held.time = event.timeStamp
    go(held.from + Math.round(faces) * unit)
  }

  const drop = (event: PointerEvent) => {
    const s = m.current
    const { held } = s
    if (!held) return
    s.held = null
    // a flick keeps the drum rolling a few digits more
    const speed = event.timeStamp - held.time < 70 && event.type === 'pointerup' ? held.speed : 0
    const more = Math.round(Math.max(-9, Math.min(9, speed * 260)))
    s.all[held.place].speed = speed * 1000
    go(s.value + more * 10 ** held.place, true)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[event.key]
    const to = event.key === 'Home' ? min : event.key === 'End' ? max : by && m.current.value + by
    if (to === undefined) return
    event.preventDefault()
    go(to)
  }

  const used = drumsFor(value)
  return (
    <div ref={root} className="drums" style={{ '--corner': `${corner}px` } as CSSProperties}>
      <button
        type="button"
        className="drums-key"
        aria-label="Uno menos"
        data-sign="minus"
        onPointerDown={(event) => press(event, -1)}
        onPointerEnter={(event) => event.pointerType === 'mouse' && lean(-1)}
        onPointerLeave={() => {
          letGo()
          lean(0)
        }}
        onPointerCancel={letGo}
        onClick={() => click(-1)}
      />
      <div
        className="drums-row"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: places }, (_, i) => places - 1 - i).map((place) => (
          <span
            key={place}
            className="drums-window"
            data-off={place >= used || undefined}
            aria-hidden="true"
            onPointerDown={(event) => take(event, place)}
            onPointerMove={roll}
            onPointerUp={drop}
            onPointerCancel={drop}
          >
            <span className="drums-lens">
              <span
                ref={(el) => {
                  drums.current[place] = el
                }}
                className="drums-drum"
              >
                {DIGITS.map((digit) => (
                  <span key={digit} style={{ transform: `rotateX(${-digit * FACE}deg) translateZ(70px)` }}>
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="drums-key"
        aria-label="Uno más"
        data-sign="plus"
        onPointerDown={(event) => press(event, 1)}
        onPointerEnter={(event) => event.pointerType === 'mouse' && lean(1)}
        onPointerLeave={() => {
          letGo()
          lean(0)
        }}
        onPointerCancel={letGo}
        onClick={() => click(1)}
      />
    </div>
  )
}
