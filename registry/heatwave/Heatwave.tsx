import { useEffect, useRef } from 'react'

/*
 * Heatwave: a generative background of heat arcs that rise from one point and
 * spread as they climb, shimmering like air over hot asphalt. The pointer
 * warms the arcs around it and a click sends a pressure wave through them.
 * Our own take on the idea of React Bits' Heatwave, written from scratch on a
 * 2D canvas.
 */

interface HeatwaveProps {
  /** Colour of the heat at its hottest. */
  color?: string
  /** How bright and thick the arcs are, 0..100. */
  intensity?: number
  /** How fast the arcs rise, 0.2..3. */
  speed?: number
  /** How many arcs are in the air at once. */
  arcs?: number
  /** Where the arcs are born, as fractions of the width and height. */
  origin?: { x: number; y: number }
  /** Warm up under the pointer and send a wave on click. */
  interactive?: boolean
  className?: string
}

interface Wave {
  x: number
  y: number
  born: number
}

const SEGMENTS = 72
const WAVE_LIFE = 1.4
const BACKGROUND = '12, 9, 8'

/** '#ff6a2b' → [255, 106, 43]; anything else falls back to orange. */
function toRgb(hex: string): [number, number, number] {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim())
  if (!match) return [255, 106, 43]
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)]
}

export function Heatwave({
  color = '#ff6a2b',
  intensity = 60,
  speed = 1,
  arcs = 14,
  origin = { x: 0.5, y: 1.04 },
  interactive = true,
  className,
}: HeatwaveProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // the loop reads the latest props without restarting
  const settings = useRef({ color, intensity, speed, arcs, origin, interactive })
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, heat: 0, inside: false })
  const waves = useRef<Wave[]>([])
  const schedule = useRef<() => void>(() => {})

  useEffect(() => {
    settings.current = { color, intensity, speed, arcs, origin, interactive }
    schedule.current()
  }, [color, intensity, speed, arcs, origin, interactive])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let raf = 0
    let visible = true
    let clock = 0
    let last = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = el.clientWidth
      height = el.clientHeight
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = `rgb(${BACKGROUND})`
      ctx.fillRect(0, 0, width, height)
    }

    const draw = (now: number) => {
      const s = settings.current
      const p = pointer.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!still.matches) clock += dt * s.speed

      // ease the hot spot toward the pointer, and its warmth in and out
      p.x += (p.tx - p.x) * 0.14
      p.y += (p.ty - p.y) * 0.14
      p.heat += ((p.inside && s.interactive ? 1 : 0) - p.heat) * 0.08

      // a translucent wash instead of a clear leaves a short shimmering trail
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = `rgba(${BACKGROUND}, ${still.matches ? 1 : 0.3})`
      ctx.fillRect(0, 0, width, height)

      const [r, g, b] = toRgb(s.color)
      const power = s.intensity / 100
      const ox = s.origin.x * width
      const oy = s.origin.y * height
      const reach = Math.hypot(Math.max(ox, width - ox), oy) * 1.08
      const seconds = now / 1000

      // the source: a soft ember where the arcs are born
      const ember = ctx.createRadialGradient(ox, oy, 0, ox, oy, reach * 0.45)
      ember.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.22 * power})`)
      ember.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
      ctx.fillStyle = ember
      ctx.fillRect(0, 0, width, height)

      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      waves.current = waves.current.filter((w) => seconds - w.born < WAVE_LIFE)

      // warmth is painted as gradients centred on the pointer and on each
      // wave front, so every arc stays one smooth stroke
      let warmth: CanvasGradient | null = null
      if (p.heat > 0.01) {
        warmth = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 170)
        warmth.addColorStop(0, `rgba(255, 244, 230, ${0.85 * p.heat})`)
        warmth.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${0.7 * p.heat})`)
        warmth.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
      }
      const fronts = waves.current.map((w) => {
        const t = (seconds - w.born) / WAVE_LIFE
        const front = Math.max(1, t * reach * 0.9)
        const ring = ctx.createRadialGradient(w.x, w.y, Math.max(0, front - 40), w.x, w.y, front + 40)
        const a = (1 - t) ** 1.5
        ring.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
        ring.addColorStop(0.5, `rgba(255, 240, 225, ${0.9 * a})`)
        ring.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
        return { w, t, front, ring }
      })

      const count = Math.round(s.arcs)
      for (let i = 0; i < count; i++) {
        // each arc's age: 0 at the source, 1 when it fades out at the edge
        const age = (clock * 0.12 + i / count) % 1
        const radius = 8 + Math.pow(age, 0.8) * reach
        // fade in quickly, cool slowly
        const life = Math.min(1, age * 8) * Math.pow(1 - age, 1.6)
        if (life < 0.01) continue
        const seed = i * 12.9898

        const path = new Path2D()
        for (let k = 0; k <= SEGMENTS; k++) {
          const angle = Math.PI * (1.04 + (k / SEGMENTS) * 0.92)
          // the shimmer: layered slow waves along each arc
          const wobble =
            Math.sin(angle * 6 + clock * 2.1 + seed) * 0.5 +
            Math.sin(angle * 11 - clock * 3.3 + seed * 1.7) * 0.3 +
            Math.sin(angle * 3 + clock * 1.3 + seed * 0.4) * 0.2
          let rad = radius * (1 + wobble * 0.035 * (0.4 + age))
          const bx = ox + Math.cos(angle) * rad
          const by = oy + Math.sin(angle) * rad

          // the pointer lifts the arcs a little; a wave front pushes them out
          if (p.heat > 0.01) {
            const d = Math.hypot(bx - p.x, by - p.y)
            rad += p.heat * 10 * Math.exp(-(d * d) / 6000)
          }
          for (const f of fronts) {
            const d = Math.hypot(bx - f.w.x, by - f.w.y)
            rad += Math.exp(-((d - f.front) ** 2) / 900) * (1 - f.t) * 16
          }
          const x = ox + Math.cos(angle) * rad
          const y = oy + Math.sin(angle) * rad
          if (k === 0) path.moveTo(x, y)
          else path.lineTo(x, y)
        }

        // young arcs run hotter, closer to white
        const hot = (1 - age) * 0.35
        const cr = Math.round(r + (255 - r) * hot)
        const cg = Math.round(g + (255 - g) * hot)
        const cb = Math.round(b + (255 - b) * hot)
        const alpha = life * (0.25 + 0.6 * power)

        ctx.globalAlpha = 1
        // a wide faint stroke for the glow, a thin one for the core
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.16})`
        ctx.lineWidth = 6 + 8 * power
        ctx.stroke(path)
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`
        ctx.lineWidth = 0.9 + 1.3 * power
        ctx.stroke(path)

        ctx.globalAlpha = life
        if (warmth) {
          ctx.strokeStyle = warmth
          ctx.lineWidth = 3 + 5 * power
          ctx.stroke(path)
        }
        for (const f of fronts) {
          ctx.strokeStyle = f.ring
          ctx.lineWidth = 2 + 2 * power
          ctx.stroke(path)
        }
      }
      ctx.globalAlpha = 1
      // the wave's own faint ring
      for (const w of waves.current) {
        const t = (seconds - w.born) / WAVE_LIFE
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.35 * (1 - t) ** 2})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(w.x, w.y, t * reach * 0.9, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    const tick = (now: number) => {
      raf = 0
      draw(now)
      const p = pointer.current
      const busy = !still.matches || p.heat > 0.01 || p.inside || waves.current.length > 0
      if (visible && busy) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf && visible) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    schedule.current = wake

    resize()
    const sizer = new ResizeObserver(() => {
      resize()
      wake()
    })
    sizer.observe(el)
    // only animate while on screen
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    watcher.observe(el)
    still.addEventListener('change', wake)
    wake()

    return () => {
      cancelAnimationFrame(raf)
      sizer.disconnect()
      watcher.disconnect()
      still.removeEventListener('change', wake)
      schedule.current = () => {}
    }
  }, [])

  const locate = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointer.current
    const { x, y } = locate(event)
    if (!p.inside) {
      // start the hot spot where the pointer came in, not where it left
      p.x = x
      p.y = y
    }
    p.tx = x
    p.ty = y
    p.inside = true
    schedule.current()
  }

  const leave = () => {
    pointer.current.inside = false
    schedule.current()
  }

  const press = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!settings.current.interactive) return
    move(event)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { x, y } = locate(event)
    waves.current.push({ x, y, born: performance.now() / 1000 })
    schedule.current()
  }

  return (
    <canvas
      ref={canvas}
      className={['heatwave', className].filter(Boolean).join(' ')}
      onPointerMove={move}
      onPointerEnter={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onPointerDown={press}
      role="img"
      aria-label="Arcos de calor que suben desde la parte inferior"
    />
  )
}
