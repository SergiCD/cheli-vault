import { useEffect, useRef } from 'react'

/*
 * Magnetic grid: a field of thin needles, like iron filings round a magnet.
 * Each needle turns on its own spring to point at the pointer, and grows
 * longer and darker the closer it is; further out they settle back into a
 * slow drifting current, so the grid is never still. A click sends a ring
 * out from that point, and every needle it passes spins half a turn, the
 * spring overshooting a little as it lands. A needle has no head or tail,
 * so angles are worked out modulo half a turn and none ever flips round.
 */

interface MagneticGridProps {
  /** Needles across. */
  cols?: number
  /** Needles down. */
  rows?: number
  /** Distance between needles, in pixels. */
  gap?: number
  /** Length of a needle at rest, in pixels. */
  length?: number
  /** Spring stiffness: higher snaps round faster, lower sways. */
  stiffness?: number
  /** Follow the pointer and ripple on click. */
  interactive?: boolean
}

const HALF = Math.PI
/* wrap an angle difference into -90°..90°: a needle looks the same both ways round */
const wrapHalf = (a: number) => ((((a + HALF / 2) % HALF) + HALF) % HALF) - HALF / 2
/* how fast a click's ring travels, px per second */
const RIPPLE_SPEED = 520

/** "#rrggbb" or "rgb(r g b)" to [r, g, b]. */
function parseColor(value: string, fallback: [number, number, number]): [number, number, number] {
  const v = value.trim()
  if (v.startsWith('#') && v.length === 7)
    return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]
  const m = v.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : fallback
}

export function MagneticGrid({
  cols = 13,
  rows = 7,
  gap = 26,
  length = 14,
  stiffness = 140,
  interactive = true,
}: MagneticGridProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const settings = useRef({ length, stiffness, interactive })
  const pointer = useRef({ x: 0, y: 0, inside: false })
  const ripples = useRef<{ x: number; y: number; t: number; id: number }[]>([])
  const nextId = useRef(1)

  useEffect(() => {
    settings.current = { length, stiffness, interactive }
  }, [length, stiffness, interactive])

  const pad = gap
  const width = (cols - 1) * gap + pad * 2
  const height = (rows - 1) * gap + pad * 2

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = Math.round(width * dpr)
    el.height = Math.round(height * dpr)

    const needles = Array.from({ length: cols * rows }, (_, i) => ({
      x: pad + (i % cols) * gap,
      y: pad + Math.floor(i / cols) * gap,
      a: 0,
      va: 0,
      spin: 0,
      vspin: 0,
      spinGoal: 0,
      len: settings.current.length,
      vlen: 0,
      pull: 0,
      seen: 0,
    }))

    let ink: [number, number, number] = [23, 24, 26]
    let glow: [number, number, number] = [34, 49, 221]
    const readColors = () => {
      const css = getComputedStyle(el)
      ink = parseColor(css.getPropertyValue('--ink'), ink)
      glow = parseColor(css.getPropertyValue('--focus'), glow)
    }
    readColors()

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    let last = performance.now()
    let clock = 0
    let sinceColors = 0

    /** Where each needle wants to point, how strongly the pointer pulls it. */
    const goalOf = (n: (typeof needles)[number]) => {
      // the drifting current: a slow flow field that wanders over time
      const flow = Math.sin(n.x * 0.018 + clock * 0.35) * 1.4 + Math.cos(n.y * 0.022 - clock * 0.28) * 1.1
      const p = pointer.current
      if (!(settings.current.interactive && p.inside)) return { angle: flow, pull: 0 }
      const dx = p.x - n.x
      const dy = p.y - n.y
      const reach = gap * 3.2
      const pull = Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach))
      // blend the two directions as doubled angles, so half-turn symmetry holds
      const at = Math.atan2(dy, dx)
      const bx = Math.cos(2 * flow) * (1 - pull) + Math.cos(2 * at) * pull * 3
      const by = Math.sin(2 * flow) * (1 - pull) + Math.sin(2 * at) * pull * 3
      return { angle: Math.atan2(by, bx) / 2, pull }
    }

    const step = (dt: number, now: number) => {
      clock += dt
      const k = settings.current.stiffness
      const c = 2 * Math.sqrt(k) * 0.5
      for (const n of needles) {
        const g = goalOf(n)
        n.pull += (g.pull - n.pull) * (1 - Math.exp(-dt * 8))
        n.va += (k * wrapHalf(g.angle - n.a) - c * n.va) * dt
        n.a += n.va * dt
        const lenGoal = settings.current.length * (1 + 0.85 * n.pull)
        n.vlen += (k * (lenGoal - n.len) - c * n.vlen) * dt
        n.len += n.vlen * dt
        // a passing ring spins the needle half a turn
        for (const r of ripples.current) {
          if (n.seen >= r.id) continue
          if (Math.hypot(n.x - r.x, n.y - r.y) <= ((now - r.t) / 1000) * RIPPLE_SPEED) {
            n.seen = r.id
            n.spinGoal += HALF
          }
        }
        n.vspin += (k * 0.8 * (n.spinGoal - n.spin) - c * 0.8 * n.vspin) * dt
        n.spin += n.vspin * dt
      }
      // rings that have crossed the whole grid are done
      const far = Math.hypot(width, height) / RIPPLE_SPEED
      ripples.current = ripples.current.filter((r) => (now - r.t) / 1000 < far + 0.2)
    }

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineWidth = 2
      for (const n of needles) {
        const angle = n.a + n.spin
        const hx = (Math.cos(angle) * n.len) / 2
        const hy = (Math.sin(angle) * n.len) / 2
        // ink that darkens and takes a hint of the accent close to the pointer
        const tint = n.pull * n.pull * 0.7
        const r = ink[0] + (glow[0] - ink[0]) * tint
        const g = ink[1] + (glow[1] - ink[1]) * tint
        const b = ink[2] + (glow[2] - ink[2]) * tint
        ctx.strokeStyle = `rgb(${r | 0} ${g | 0} ${b | 0} / ${(0.32 + 0.68 * n.pull).toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(n.x - hx, n.y - hy)
        ctx.lineTo(n.x + hx, n.y + hy)
        ctx.stroke()
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      sinceColors += dt
      // the theme may change under us; catch up twice a second
      if (sinceColors > 0.5) {
        readColors()
        sinceColors = 0
      }
      step(dt, now)
      draw()
      if (visible) raf = requestAnimationFrame(frame)
    }

    if (still) {
      // no motion: needles go straight to where they point, drawn on demand
      const settle = () => {
        readColors()
        for (const n of needles) {
          const g = goalOf(n)
          n.a = g.angle
          n.pull = g.pull
          n.len = settings.current.length * (1 + 0.85 * g.pull)
        }
        draw()
      }
      settle()
      el.addEventListener('pointermove', settle)
      el.addEventListener('pointerleave', settle)
      return () => {
        el.removeEventListener('pointermove', settle)
        el.removeEventListener('pointerleave', settle)
      }
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(raf)
      if (visible) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    })
    io.observe(el)
    raf = requestAnimationFrame(frame)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [cols, rows, gap, pad, width, height])

  const locate = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    pointer.current.x = ((event.clientX - box.left) / box.width) * width
    pointer.current.y = ((event.clientY - box.top) / box.height) * height
    pointer.current.inside = true
  }

  return (
    <canvas
      ref={canvas}
      className="magnetic"
      style={{ width, height }}
      role="img"
      aria-label="Una rejilla de agujas que se orientan hacia el cursor como limaduras alrededor de un imán."
      onPointerMove={locate}
      onPointerDown={(event) => {
        if (!settings.current.interactive) return
        locate(event)
        ripples.current.push({ x: pointer.current.x, y: pointer.current.y, t: performance.now(), id: nextId.current++ })
      }}
      onPointerLeave={() => {
        pointer.current.inside = false
      }}
    />
  )
}
