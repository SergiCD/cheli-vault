import { type CSSProperties, useEffect, useRef } from 'react'

/*
 * Wheel picker: values on a drum that turns in 3D. Drag it and let go and it
 * keeps spinning with your speed, slows down and clicks onto the nearest
 * value with a small overshoot. The mouse wheel turns it one step at a time,
 * a tap on a value brings it to the middle, and the arrow keys, Page Up/Down,
 * Home and End work like on any number field. The drum in use swells a little
 * until it comes to rest, so with two side by side you see which one you have. It can loop or stop at the
 * ends, where it gives like rubber.
 */

const ROW = 40
/* how long a drum stays swollen after it rests, so steps do not make it blink */
const LINGER_MS = 320

interface WheelPickerProps {
  items: readonly string[]
  defaultIndex?: number
  /** Keep turning past the last value back to the first. */
  loop?: boolean
  /** How many rows show, the chosen one in the middle. */
  rows?: number
  /** Degrees between rows on the drum: more is a tighter curve. */
  curve?: number
  /** Draw the highlight band behind the chosen row. */
  band?: boolean
  /** What the field is, for screen readers. */
  label: string
  onChange?: (index: number, value: string) => void
  className?: string
}

export function WheelPicker({
  items,
  defaultIndex = 0,
  loop = true,
  rows = 5,
  curve = 22,
  band = true,
  label,
  onChange,
  className,
}: WheelPickerProps) {
  const root = useRef<HTMLDivElement>(null)
  const cells = useRef<(HTMLSpanElement | null)[]>([])
  const n = items.length
  // where the drum is (in rows), how fast it turns, and where it is heading
  const m = useRef({ pos: defaultIndex, vel: 0, goal: defaultIndex, raf: 0, chosen: defaultIndex })
  const drag = useRef<{ y: number; pos: number; t: number; v: number; moved: number } | null>(null)
  const rest = useRef(0)
  const opts = useRef({ loop, rows, curve, onChange, items })

  useEffect(() => {
    opts.current = { loop, rows, curve, onChange, items }
    paint()
  })

  const wrap = (i: number) => ((Math.round(i) % n) + n) % n

  /** Lay every row on the drum for the current position. */
  function paint() {
    const { loop, rows, curve } = opts.current
    const pos = m.current.pos
    const radius = ROW / 2 / Math.tan(((curve / 2) * Math.PI) / 180)
    const reach = rows / 2 + 0.5
    cells.current.forEach((cell, i) => {
      if (!cell) return
      let d = i - pos
      if (loop) d = ((((d + n / 2) % n) + n) % n) - n / 2
      const angle = d * curve
      if (Math.abs(d) > reach + 0.5 || Math.abs(angle) >= 90) {
        cell.style.visibility = 'hidden'
        return
      }
      cell.style.visibility = 'visible'
      cell.style.transform = `translateY(-50%) rotateX(${(-angle).toFixed(2)}deg) translateZ(${radius.toFixed(1)}px)`
      cell.style.opacity = Math.max(0, 1 - (Math.abs(d) / reach) ** 1.4 * 0.85).toFixed(3)
    })
    root.current?.style.setProperty('--radius', `${radius.toFixed(1)}px`)
    const index = wrap(pos)
    root.current?.setAttribute('aria-valuenow', String(index))
    root.current?.setAttribute('aria-valuetext', opts.current.items[index] ?? '')
  }

  /** Swell while in use; shrink back a moment after it comes to rest. */
  const swell = () => {
    window.clearTimeout(rest.current)
    root.current?.setAttribute('data-active', '')
  }
  const leave = () => {
    window.clearTimeout(rest.current)
    rest.current = window.setTimeout(() => root.current?.removeAttribute('data-active'), LINGER_MS)
  }

  /** Clamp a goal to the ends when the drum does not loop. */
  const fit = (goal: number) => (opts.current.loop ? Math.round(goal) : Math.min(n - 1, Math.max(0, Math.round(goal))))

  const choose = (goal: number) => {
    const s = m.current
    s.goal = fit(goal)
    const index = wrap(s.goal)
    if (index !== s.chosen) {
      s.chosen = index
      opts.current.onChange?.(index, opts.current.items[index])
    }
    run()
  }

  /** Spring towards the goal; stops once it rests there. */
  function run() {
    const s = m.current
    cancelAnimationFrame(s.raf)
    swell()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.pos = s.goal
      s.vel = 0
      paint()
      leave()
      return
    }
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      s.vel += (170 * (s.goal - s.pos) - 22 * s.vel) * dt
      s.pos += s.vel * dt
      if (Math.abs(s.goal - s.pos) < 0.002 && Math.abs(s.vel) < 0.02) {
        s.pos = s.goal
        s.vel = 0
        paint()
        leave()
        return
      }
      paint()
      s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const el = root.current
    const motion = m.current
    if (!el) return
    // one row per notch; a trackpad's many small deltas add up to rows
    let acc = 0
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      acc += event.deltaY
      const steps = Math.trunc(acc / 40)
      if (!steps) return
      acc -= steps * 40
      choose(m.current.goal + steps)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      cancelAnimationFrame(motion.raf)
      window.clearTimeout(rest.current)
    }
    // choose reads everything it needs from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    cancelAnimationFrame(m.current.raf)
    swell()
    drag.current = { y: event.clientY, pos: m.current.pos, t: performance.now(), v: 0, moved: 0 }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const s = m.current
    const now = performance.now()
    // a swollen drum has taller rows: the value stays under the finger
    const el = event.currentTarget
    d.pos -= (event.clientY - d.y) / (ROW * (el.getBoundingClientRect().height / el.offsetHeight || 1))
    d.moved += Math.abs(event.clientY - d.y)
    d.y = event.clientY
    let next = d.pos
    // past an end of a drum that does not loop, it gives like rubber
    if (!opts.current.loop) {
      if (next < 0) next = -(1 - Math.exp(next / 1.5)) * 1.5
      if (next > n - 1) next = n - 1 + (1 - Math.exp(-(next - n + 1) / 1.5)) * 1.5
    }
    const dt = Math.max(1, now - d.t) / 1000
    // speed in rows per second, smoothed so one jumpy event does not fling it
    d.v = d.v * 0.7 + ((next - s.pos) / dt) * 0.3
    d.t = now
    s.pos = next
    paint()
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    const s = m.current
    if (d.moved < 4) {
      // a tap: bring the tapped row to the middle
      const box = event.currentTarget.getBoundingClientRect()
      choose(s.pos + Math.round((event.clientY - (box.top + box.height / 2)) / ROW))
      return
    }
    // a throw: carry on with the hand's speed, then settle on a row
    s.vel = d.v
    choose(s.pos + d.v * 0.28)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[event.key]
    const goal = m.current.goal
    if (by !== undefined) choose(goal + by)
    else if (event.key === 'Home') choose(goal - wrap(goal))
    else if (event.key === 'End') choose(goal - wrap(goal) + n - 1)
    else return
    event.preventDefault()
  }

  return (
    <div
      ref={root}
      className={['wheel', className].filter(Boolean).join(' ')}
      style={{ '--rows': rows } as CSSProperties}
      data-band={band || undefined}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={n - 1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <div className="wheel-drum" aria-hidden="true">
        {items.map((item, i) => (
          <span
            key={item + i}
            ref={(el) => {
              cells.current[i] = el
            }}
            className="wheel-cell"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
