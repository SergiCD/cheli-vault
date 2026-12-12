import { type CSSProperties, useCallback, useEffect, useId, useRef, useState } from 'react'

/*
 * Cursor badge: a project's photo with its call to action on the cursor. At
 * rest a small arrow waits in the corner. Come over the photo and it flies to
 * the pointer on a spring, grows, and its words open out into a ring that
 * turns round the arrow, faster the quicker you move. Click and the project
 * opens out of the badge itself: a circle of ink fills the photo, the title
 * rises line by line, and the badge goes back to its corner as a cross, out of
 * the way of the reading, growing again when you come near. Click and it all
 * goes back into it. Touch and keyboard get the same thing from the
 * corner. Grown out of the turning seal on the Unta'l bakery site.
 */

const W = 288
const H = 360
/* the disc at rest, and how far its centre sits from the corner */
const REST = 48
const INSET = 40
/* from the edge of the disc to the line the words stand on */
const EDGE = 14

interface CursorBadgeProps {
  /** The photo of the project. */
  image?: string
  alt?: string
  /** The call to action that turns round the arrow. */
  label?: string
  /** The same ring once the project is open. */
  closeLabel?: string
  title?: string
  /** A short line over the title. */
  kicker?: string
  text?: string
  /** Diameter of the badge on the cursor, in pixels. */
  size?: number
  /** Spring stiffness: higher sticks to the cursor, lower trails behind. */
  stiffness?: number
  onToggle?: (open: boolean) => void
}

/** The words repeated round a circle until they fill it, spaced to close exactly. */
function Ring({ words, size, path, className }: { words: string; size: number; path: string; className: string }) {
  const around = Math.PI * (size - EDGE * 2)
  const piece = `${words.trim().toUpperCase()} · `
  const times = Math.max(1, Math.round(around / (piece.length * 7.4)))
  return (
    <text className={className}>
      <textPath href={`#${path}`} textLength={around - 1} lengthAdjust="spacing">
        {piece.repeat(times)}
      </textPath>
    </text>
  )
}

export function CursorBadge({
  image = '/img/cursor-badge.jpg',
  alt = 'Un arco de roca roja en mitad del desierto',
  label = 'Ver proyecto',
  closeLabel = 'Cerrar',
  title = 'Mar de arena',
  kicker = 'Fotografía, 2026',
  text = 'Una semana siguiendo la luz entre los arcos de piedra del desierto.',
  size = 94,
  stiffness = 190,
  onToggle,
}: CursorBadgeProps) {
  const root = useRef<HTMLButtonElement>(null)
  const ring = useRef<SVGSVGElement>(null)
  const sheet = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const id = useId()
  const path = `${id}-ring`
  const settings = useRef({ stiffness, size })
  const s = useRef({
    raf: 0,
    last: 0,
    angle: 0,
    // inside: there is a pointer (or focus) to follow; open: the project is showing
    inside: false,
    open: false,
    goal: { x: W - INSET, y: H - INSET },
    x: W - INSET,
    y: H - INSET,
    vx: 0,
    vy: 0,
    grow: 0,
    vgrow: 0,
  })

  const wake = useCallback(() => {
    const m = s.current
    const el = root.current
    if (!el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paint = () => {
      const speed = Math.hypot(m.vx, m.vy)
      // it stretches a little along its path when it is thrown about
      const stretch = still ? 0 : Math.min(0.16, speed / 9000)
      const way = Math.atan2(m.vy, m.vx)
      el.style.setProperty('--x', `${m.x.toFixed(2)}px`)
      el.style.setProperty('--y', `${m.y.toFixed(2)}px`)
      el.style.setProperty('--grow', m.grow.toFixed(4))
      el.style.setProperty('--way', `${way.toFixed(3)}rad`)
      el.style.setProperty('--stretch', stretch.toFixed(4))
      ring.current?.style.setProperty('rotate', `${m.angle.toFixed(2)}deg`)
    }
    // already running: it will pick the change up on its next frame
    if (m.raf) return
    m.last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - m.last) / 1000)
      m.last = now
      const { size: d } = settings.current
      // open, the badge stays in its corner and only grows when you come near
      const near = Math.hypot(m.goal.x - (W - INSET), m.goal.y - (H - INSET)) < d * 0.8
      const on = m.inside && (!m.open || near)
      const grown = on ? 1 : 0
      const corner = on ? d / 2 + 12 : INSET
      const to = m.inside && !m.open ? m.goal : { x: W - corner, y: H - corner }
      if (still) {
        Object.assign(m, { x: to.x, y: to.y, vx: 0, vy: 0, grow: grown, vgrow: 0 })
        paint()
        m.raf = 0
        return
      }
      const k = settings.current.stiffness
      const c = 2 * Math.sqrt(k) * 0.72
      m.vx += (k * (to.x - m.x) - c * m.vx) * dt
      m.vy += (k * (to.y - m.y) - c * m.vy) * dt
      m.x += m.vx * dt
      m.y += m.vy * dt
      m.vgrow += (210 * (grown - m.grow) - 19 * m.vgrow) * dt
      m.grow += m.vgrow * dt
      // a steady turn, hurried along by the badge's own speed
      m.angle = (m.angle + (26 + Math.hypot(m.vx, m.vy) * 0.22) * dt) % 360
      paint()
      const moving =
        Math.abs(to.x - m.x) + Math.abs(to.y - m.y) > 0.1 ||
        Math.abs(m.vx) + Math.abs(m.vy) > 1 ||
        Math.abs(grown - m.grow) + Math.abs(m.vgrow) > 0.002
      // grown, the ring keeps turning; parked in its corner, nothing runs
      if (on || moving) m.raf = requestAnimationFrame(step)
      else m.raf = 0
    }
    m.raf = requestAnimationFrame(step)
  }, [])

  useEffect(() => {
    settings.current = { stiffness, size }
  }, [stiffness, size])

  useEffect(() => {
    const m = s.current
    return () => {
      cancelAnimationFrame(m.raf)
      m.raf = 0
    }
  }, [])

  const aim = (event: React.PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    s.current.goal = {
      x: ((event.clientX - box.left) / box.width) * W,
      y: ((event.clientY - box.top) / box.height) * H,
    }
  }

  const hover = (inside: boolean) => {
    s.current.inside = inside
    wake()
  }

  const toggle = (next: boolean) => {
    if (next === open) return
    // the ink opens from, and goes back to, wherever the badge is now; its centre
    // jumps there first, or it would slide across from the last place it was
    const ink = sheet.current
    if (ink) ink.style.transition = 'none'
    root.current?.style.setProperty('--ox', `${s.current.x.toFixed(1)}px`)
    root.current?.style.setProperty('--oy', `${s.current.y.toFixed(1)}px`)
    if (ink) {
      void ink.offsetWidth
      ink.style.transition = ''
    }
    s.current.open = next
    wake()
    setOpen(next)
    onToggle?.(next)
  }

  return (
    <button
      ref={root}
      type="button"
      className="cbg"
      data-open={open || undefined}
      aria-expanded={open}
      aria-label={open ? `${closeLabel}: ${title}` : `${label}: ${title}`}
      aria-describedby={open ? `${id}-text` : undefined}
      style={{ width: W, height: H, '--size': `${size}px`, '--rest': REST / size } as CSSProperties}
      onPointerEnter={(event) => {
        // a finger has no hover: on touch the badge stays in its corner
        if (event.pointerType === 'touch') return
        aim(event)
        hover(true)
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') return
        aim(event)
        // open or with less motion nothing else is running to notice the move
        wake()
      }}
      onPointerLeave={() => hover(false)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible') && !s.current.inside) {
          s.current.goal = { x: W / 2, y: H / 2 }
          hover(true)
        }
      }}
      onBlur={() => hover(false)}
      onClick={() => toggle(!open)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') toggle(false)
      }}
    >
      <span className="cbg-frame">
        <img className="cbg-photo" src={image} alt={alt} draggable={false} />
        {/* the project, behind a circle that opens from the badge */}
        <span ref={sheet} className="cbg-sheet" aria-hidden={!open}>
          <span className="cbg-line cbg-kicker">{kicker}</span>
          <span className="cbg-line cbg-title">{title}</span>
          <span className="cbg-line cbg-text" id={`${id}-text`}>
            {text}
          </span>
        </span>
      </span>

      <span className="cbg-badge" aria-hidden="true">
        <span className="cbg-disc" />
        <svg ref={ring} className="cbg-ring" viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <path
              id={path}
              d={`M ${size / 2},${EDGE} a ${size / 2 - EDGE},${size / 2 - EDGE} 0 1,1 0,${size - EDGE * 2} a ${size / 2 - EDGE},${size / 2 - EDGE} 0 1,1 0,${EDGE * 2 - size}`}
            />
          </defs>
          <Ring words={label} size={size} path={path} className="cbg-words" />
          <Ring words={closeLabel} size={size} path={path} className="cbg-words cbg-words-close" />
        </svg>
        {/* an arrow whose shaft and head fold into a cross */}
        <svg className="cbg-arrow" viewBox="0 0 24 24" width="24" height="24">
          <path className="cbg-shaft" d="M6 18 18 6" />
          <path className="cbg-head" d="M8.5 6H18v9.5" />
          <path className="cbg-cross" d="M6 6l12 12" />
        </svg>
      </span>
    </button>
  )
}
