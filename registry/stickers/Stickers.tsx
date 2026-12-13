import { useEffect, useRef } from 'react'

/*
 * Stickers: a few die-cut stickers on a board. Grab one and it peels up,
 * leans toward where you drag it, flies on when you let go fast, and sticks
 * back down with a little bounce. Hovering lifts it at one corner. Arrow keys
 * move the focused one. From the Unta'l bakery site, rebuilt without GSAP.
 */

const W = 400
const H = 320

interface Sticker {
  id: string
  src: string
  label: string
  /** Width on the board, in pixels; the height follows the picture. */
  w: number
  x: number
  y: number
  rot: number
}

/* die-cut artwork in public/img, cropped tight to the shape */
const STICKERS: Sticker[] = [
  {
    id: 'scd',
    src: '/img/stickers-5.png',
    label: 'Pegatina SergiCantero con estrellas',
    w: 132,
    x: 0.25,
    y: 0.27,
    rot: -8,
  },
  { id: 'studio', src: '/img/stickers-2.png', label: 'Pegatina Studio Sergi Cantero', w: 150, x: 0.7, y: 0.22, rot: 6 },
  {
    id: 'computer',
    src: '/img/stickers-3.png',
    label: 'Pegatina de un ordenador sonriente',
    w: 104,
    x: 0.78,
    y: 0.68,
    rot: 9,
  },
  { id: 'dragon', src: '/img/stickers-4.png', label: 'Pegatina Cheli con un dragón', w: 84, x: 0.22, y: 0.72, rot: -5 },
  { id: 'sergi', src: '/img/stickers-1.png', label: 'Pegatina Sergi en rojo', w: 140, x: 0.5, y: 0.5, rot: 3 },
]

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

interface StickersProps {
  /** Let go while moving and the sticker flies on before it sticks. */
  inertia?: boolean
  /** How far a sticker leans toward where it is dragged, in degrees. */
  tilt?: number
  /** Lift a corner on hover, as if about to peel it off. */
  peel?: boolean
}

export function Stickers({ inertia = true, tilt = 18, peel = true }: StickersProps) {
  const board = useRef<HTMLDivElement>(null)
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  const pos = useRef(STICKERS.map((s) => ({ id: s.id, x: s.x * W, y: s.y * H, rot: s.rot, z: 1 })))
  const top = useRef(1)
  const drag = useRef<{ id: string; dx: number; dy: number; vx: number; vy: number; t: number } | null>(null)
  const fly = useRef(0)

  const draw = (id: string, lean = { x: 0, y: 0 }, lifted = false) => {
    const p = pos.current.find((s) => s.id === id)
    const el = els.current[id]
    if (!p || !el) return
    el.style.zIndex = String(p.z)
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${p.rot}deg)`
    const lift = el.firstElementChild as HTMLElement | null
    if (lift) {
      lift.style.transform = `perspective(600px) rotateX(${lean.x}deg) rotateY(${lean.y}deg) scale(${lifted ? 1.12 : 1})`
    }
  }

  // Draw every sticker where it starts.
  useEffect(() => {
    for (const s of pos.current) draw(s.id)
    return () => cancelAnimationFrame(fly.current)
  }, [])

  const settle = (id: string) => {
    const el = els.current[id]
    el?.setAttribute('data-state', 'settling')
    draw(id)
    window.setTimeout(() => el?.removeAttribute('data-state'), 650)
  }

  const onDown = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    if (e.button !== 0) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* a scripted pointer */
    }
    cancelAnimationFrame(fly.current)
    const p = pos.current.find((s) => s.id === id)
    const box = board.current?.getBoundingClientRect()
    if (!p || !box) return
    p.z = ++top.current
    drag.current = {
      id,
      dx: e.clientX - box.left - p.x,
      dy: e.clientY - box.top - p.y,
      vx: 0,
      vy: 0,
      t: performance.now(),
    }
    els.current[id]?.setAttribute('data-state', 'lifted')
    draw(id, { x: 12, y: -8 }, true)
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const box = board.current?.getBoundingClientRect()
    if (!d || !box) return
    const p = pos.current.find((s) => s.id === d.id)
    if (!p) return
    const now = performance.now()
    const dt = Math.max(1, now - d.t)
    const x = clamp(e.clientX - box.left - d.dx, 0, W)
    const y = clamp(e.clientY - box.top - d.dy, 0, H)
    // velocity in px/ms, smoothed so one jumpy event does not fling it
    d.vx = d.vx * 0.6 + ((x - p.x) / dt) * 0.4
    d.vy = d.vy * 0.6 + ((y - p.y) / dt) * 0.4
    d.t = now
    p.x = x
    p.y = y
    draw(d.id, { x: clamp(-d.vy * tilt * 3, -tilt, tilt), y: clamp(d.vx * tilt * 3, -tilt, tilt) }, true)
  }

  const onUp = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    const p = pos.current.find((s) => s.id === d.id)
    if (!p) return
    if (!inertia || Math.hypot(d.vx, d.vy) < 0.15) {
      settle(d.id)
      return
    }
    // fly on, slowing down, bouncing softly off the board's edges
    let vx = d.vx * 16
    let vy = d.vy * 16
    const step = () => {
      p.x += vx
      p.y += vy
      if (p.x < 0 || p.x > W) vx *= -0.5
      if (p.y < 0 || p.y > H) vy *= -0.5
      p.x = clamp(p.x, 0, W)
      p.y = clamp(p.y, 0, H)
      vx *= 0.9
      vy *= 0.9
      draw(d.id, { x: clamp(-vy * tilt * 0.2, -tilt, tilt), y: clamp(vx * tilt * 0.2, -tilt, tilt) }, true)
      if (Math.hypot(vx, vy) > 0.4) fly.current = requestAnimationFrame(step)
      else settle(d.id)
    }
    fly.current = requestAnimationFrame(step)
  }

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>, id: string) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const p = pos.current.find((s) => s.id === id)
    if (!move || !p) return
    e.preventDefault()
    const by = e.shiftKey ? 48 : 16
    p.x = clamp(p.x + move[0] * by, 0, W)
    p.y = clamp(p.y + move[1] * by, 0, H)
    p.z = ++top.current
    settle(id)
  }

  return (
    <div ref={board} className="stk-board" style={{ width: W, height: H }} data-peel={peel || undefined}>
      {STICKERS.map((s) => (
        <div
          key={s.id}
          ref={(el) => {
            els.current[s.id] = el
          }}
          className={`stk stk-${s.id}`}
          role="button"
          tabIndex={0}
          aria-roledescription="pegatina arrastrable"
          aria-label={`${s.label}. Arrástrala o muévela con las flechas.`}
          onPointerDown={(e) => onDown(e, s.id)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(e) => onKey(e, s.id)}
        >
          <div className="stk-lift">
            <div className="stk-face">
              <img src={s.src} alt="" width={s.w} draggable={false} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
