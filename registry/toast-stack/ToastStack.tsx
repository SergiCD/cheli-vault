import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { type LucideIcon, Plus, X } from 'lucide-react'
import { PEEK, pull, rubber, slot, type Spring, thrown } from './stack'

/*
 * Toast stack: new toasts rise into a stack where the older ones peek out
 * behind, smaller and fainter. Point at the stack and it opens into a list;
 * swipe a toast sideways to throw it away. Each one leaves by itself after a
 * while, but never while you are looking at the list.
 */

const W = 320
const H = 290
const TOAST = 60
const GAP = 8

export interface Toast {
  icon: LucideIcon
  title: string
  text: string
  /** A button on the toast, e.g. `Deshacer`; it closes the toast. */
  action?: string
  /** Tint the icon with the colour of things that went well. */
  good?: boolean
}

interface ToastStackProps {
  /** The toasts the button sends, in turn; the first two are there from the start. */
  toasts: readonly Toast[]
  /** Seconds a new toast stays before it leaves by itself. */
  duration?: number
  /** Keep the stack open as a list. */
  expand?: boolean
  onAction?: (toast: Toast) => void
}

interface Shown {
  id: number
  toast: Toast
}

interface Motion {
  y: Spring
  scale: Spring
  opacity: Spring
  x: Spring
  /** Seconds left before it leaves; Infinity for the ones there from the start. */
  left: number
  /** Which way it was thrown: -1, 1, or 0 when it just fades. */
  leaving: number | null
}

const spring = (at: number): Spring => ({ at, speed: 0 })

export function ToastStack({ toasts, duration = 5, expand = false, onAction }: ToastStackProps) {
  const [shown, setShown] = useState<Shown[]>(() => toasts.slice(0, 2).map((toast, id) => ({ id, toast })))
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = expand || hover || focus || pinned
  const list = useRef<HTMLOListElement>(null)
  const set = useRef({ open, duration, shown })
  const m = useRef({
    raf: 0,
    last: 0,
    next: 2,
    motion: new Map<number, Motion>(
      [0, 1].map((id, i) => {
        const at = slot(1 - i, false, TOAST, GAP)
        return [
          id,
          {
            y: spring(at.y),
            scale: spring(at.scale),
            opacity: spring(at.opacity),
            x: spring(0),
            left: Infinity,
            leaving: null,
          },
        ]
      }),
    ),
    drag: null as null | { id: number; from: number; start: number; speed: number; stamp: number; moved: number },
  })

  /** The place of each toast that is not leaving, 0 for the newest. */
  function ranks() {
    const s = m.current
    const alive = set.current.shown.filter((item) => s.motion.get(item.id)?.leaving === null)
    return new Map(alive.map((item, i) => [item.id, alive.length - 1 - i]))
  }

  function paint() {
    const s = m.current
    if (!list.current) return
    const rank = ranks()
    list.current.querySelectorAll<HTMLElement>('.toast').forEach((el) => {
      const id = Number(el.dataset.id)
      const motion = s.motion.get(id)
      if (!motion) return
      const fade = 1 - Math.min(1, Math.abs(motion.x.at) / 260) * 0.7
      el.style.transform =
        `translate(${motion.x.at.toFixed(2)}px, ${motion.y.at.toFixed(2)}px) ` + `scale(${motion.scale.at.toFixed(4)})`
      el.style.opacity = Math.max(0, motion.opacity.at * fade).toFixed(3)
      el.style.zIndex = String(10 - (rank.get(id) ?? 9))
      // the words of the ones behind hide, so only their edges peek out
      el.toggleAttribute('data-behind', !set.current.open && (rank.get(id) ?? 0) > 0)
    })
  }

  function advance(dt: number) {
    const s = m.current
    const { open: isOpen } = set.current
    const rank = ranks()
    let moving = false
    const gone: number[] = []
    s.motion.forEach((motion, id) => {
      const place = rank.get(id)
      const held = s.drag?.id === id
      if (motion.leaving === null && place !== undefined) {
        const at = slot(place, isOpen, TOAST, GAP)
        if (pull(motion.y, at.y, dt, 420, 30)) moving = true
        if (pull(motion.scale, at.scale, dt, 420, 30)) moving = true
        if (pull(motion.opacity, at.opacity, dt, 300, 30)) moving = true
        if (!held && pull(motion.x, 0, dt, 420, 26)) moving = true
        if (Number.isFinite(motion.left)) {
          moving = true
          if (!isOpen && !held) motion.left -= dt
          if (motion.left <= 0) motion.leaving = 0
        }
      } else if (motion.leaving !== null) {
        moving = true
        if (motion.leaving) pull(motion.x, motion.leaving * (W + 60), dt, 120, 16)
        else {
          // it sinks a little as it fades
          motion.y.at += 34 * dt
          pull(motion.scale, 0.9, dt, 300, 26)
        }
        pull(motion.opacity, 0, dt, 160, 22)
        if (motion.opacity.at < 0.02 || Math.abs(motion.x.at) > W + 40) gone.push(id)
      }
      if (held) moving = true
    })
    forget(gone)
    return moving
  }

  /** Drops the toasts that have finished leaving, after this frame. */
  function forget(gone: number[]) {
    if (!gone.length) return
    gone.forEach((id) => m.current.motion.delete(id))
    setTimeout(() => setShown((was) => was.filter((item) => !gone.includes(item.id))))
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // no motion: everything jumps to its place, and leaving toasts go at once
      const rank = ranks()
      const gone: number[] = []
      s.motion.forEach((motion, id) => {
        const place = rank.get(id)
        if (place === undefined) return gone.push(id)
        const at = slot(place, set.current.open, TOAST, GAP)
        Object.assign(motion, { y: spring(at.y), scale: spring(at.scale), opacity: spring(at.opacity), x: spring(0) })
      })
      forget(gone)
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

  function leave(id: number, way = 0) {
    const motion = m.current.motion.get(id)
    if (!motion || motion.leaving !== null) return
    motion.leaving = way
    run()
  }

  function add() {
    const s = m.current
    const id = s.next++
    const toast = toasts[id % toasts.length]
    s.motion.set(id, {
      y: spring(46),
      scale: spring(0.86),
      opacity: spring(0),
      x: spring(0),
      left: set.current.duration,
      leaving: null,
    })
    // the oldest makes room once the stack is full
    const alive = set.current.shown.filter((item) => s.motion.get(item.id)?.leaving === null)
    if (alive.length >= PEEK) leave(alive[0].id)
    setShown((was) => [...was, { id, toast }])
  }

  useLayoutEffect(() => {
    set.current = { open, duration, shown }
  })

  useLayoutEffect(() => {
    paint()
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a toast came or went, or the stack opened
  }, [shown, open])

  useLayoutEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  const grab = (event: PointerEvent<HTMLLIElement>, id: number) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // a simulated pointer has nothing to capture
    }
    const motion = m.current.motion.get(id)
    m.current.drag = {
      id,
      from: event.clientX,
      start: motion?.x.at ?? 0,
      speed: 0,
      stamp: event.timeStamp,
      moved: 0,
    }
    run()
  }

  const drag = (event: PointerEvent<HTMLLIElement>) => {
    const d = m.current.drag
    if (!d) return
    const motion = m.current.motion.get(d.id)
    if (!motion) return
    const x = rubber(d.start + event.clientX - d.from, 110)
    const dt = Math.max(0.004, (event.timeStamp - d.stamp) / 1000)
    d.speed += ((x - motion.x.at) / dt - d.speed) * 0.4
    d.moved = Math.max(d.moved, Math.abs(event.clientX - d.from))
    d.stamp = event.timeStamp
    motion.x.at = x
    motion.x.speed = 0
    run()
  }

  const drop = (event: PointerEvent<HTMLLIElement>) => {
    const d = m.current.drag
    m.current.drag = null
    if (!d) return
    const motion = m.current.motion.get(d.id)
    if (!motion) return
    if (thrown(motion.x.at, d.speed)) {
      motion.x.speed = d.speed
      leave(d.id, Math.sign(motion.x.at) || 1)
    } else {
      motion.x.speed = d.speed
      // a tap on a touch screen opens or closes the list
      if (d.moved < 4 && event.pointerType !== 'mouse') setPinned((was) => !was)
    }
    run()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, id: number) => {
    if (event.key !== 'Escape' && event.key !== 'Delete') return
    event.preventDefault()
    leave(id)
  }

  return (
    <div className="toasts" style={{ width: W, height: H }}>
      <ol
        ref={list}
        className="toasts-list"
        aria-live="polite"
        aria-label="Avisos"
        data-open={open || undefined}
        style={{ bottom: 64 }}
        onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocus(false)}
      >
        {shown.map(({ id, toast }) => (
          <li
            key={id}
            data-id={id}
            className="toast"
            tabIndex={0}
            style={{ height: TOAST }}
            onPointerDown={(event) => grab(event, id)}
            onPointerMove={drag}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={(event) => onKeyDown(event, id)}
          >
            <span className="toast-icon" data-good={toast.good || undefined}>
              <toast.icon size={16} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="toast-words">
              <strong>{toast.title}</strong>
              <span>{toast.text}</span>
            </span>
            {toast.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  onAction?.(toast)
                  leave(id)
                }}
              >
                {toast.action}
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Cerrar aviso" onClick={() => leave(id)}>
              <X size={13} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="toasts-add" onClick={add}>
        <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
        Nuevo aviso
      </button>
    </div>
  )
}
