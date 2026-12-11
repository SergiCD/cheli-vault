import { useEffect, useRef } from 'react'

/*
 * Thermal grid: a grid of cold grey dots seen through a thermal camera.
 * Where the heat is, the dots swell on a spring until they touch and melt
 * into one another (metaballs: each dot adds to a field, and the shape is
 * wherever the field passes 1), and the colour runs from blue cores through
 * yellow to a red middle with a magenta rim. The heat follows the pointer;
 * left alone it drifts across the grid by itself.
 */

interface ThermalGridProps {
  /** Dots across. */
  cols?: number
  /** Dots down. */
  rows?: number
  /** Radius of a cold dot, in pixels. */
  size?: number
  /** How far the heat reaches, in dots. */
  spread?: number
  /** The heat follows the pointer. */
  interactive?: boolean
}

/* the field is worked out at half size, then scaled up smooth */
const DOWNSCALE = 2
/* how much a hot dot swells */
const SWELL = 0.62

/* temperature 0..1 to colour: cool blue, pale, yellow, orange, red */
const STOPS: [number, number, number, number][] = [
  [0, 56, 92, 214],
  [0.22, 92, 150, 238],
  [0.4, 190, 228, 240],
  [0.55, 255, 232, 96],
  [0.72, 255, 160, 52],
  [0.88, 244, 74, 58],
  [1, 226, 40, 70],
]
const RIM: [number, number, number] = [196, 52, 132]
const COLD: [number, number, number] = [150, 150, 156]

function buildLut() {
  const lut = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let k = 0
    while (k < STOPS.length - 2 && t > STOPS[k + 1][0]) k++
    const a = STOPS[k]
    const b = STOPS[k + 1]
    const f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))
    const s = f * f * (3 - 2 * f)
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * s
  }
  return lut
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function ThermalGrid({ cols = 9, rows = 3, size = 16, spread = 1.2, interactive = true }: ThermalGridProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const settings = useRef({ spread, interactive })
  const pointer = useRef({ x: 0, y: 0, inside: false, pressed: false })

  useEffect(() => {
    settings.current = { spread, interactive }
  }, [spread, interactive])

  const gap = size * 2.5
  const pad = size * 2.2
  const width = Math.round((cols - 1) * gap + pad * 2)
  const height = Math.round((rows - 1) * gap + pad * 2)

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    const small = document.createElement('canvas')
    const sctx = small.getContext('2d')
    if (!el || !ctx || !sctx) return

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = Math.round(width * dpr)
    el.height = Math.round(height * dpr)
    const sw = Math.ceil(width / DOWNSCALE)
    const sh = Math.ceil(height / DOWNSCALE)
    small.width = sw
    small.height = sh
    const image = sctx.createImageData(sw, sh)
    const lut = buildLut()

    // each dot: where it sits, its heat and radius, and how fast they change
    const dots = Array.from({ length: cols * rows }, (_, i) => ({
      x: pad + (i % cols) * gap,
      y: pad + Math.floor(i / cols) * gap,
      heat: 0,
      r: size,
      vr: 0,
    }))
    // the hot spot, easing after its target (the pointer, or a slow drift)
    const spot = { x: width / 2, y: height / 2, power: 0 }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    let last = performance.now()
    let clock = 0

    const step = (dt: number) => {
      clock += dt
      const p = pointer.current
      const follow = settings.current.interactive && p.inside
      // left alone, the heat wanders along a slow figure of eight
      const tx = follow ? p.x : width / 2 + Math.sin(clock * 0.45) * width * 0.32
      const ty = follow ? p.y : height / 2 + Math.sin(clock * 0.9) * height * 0.22
      const ease = 1 - Math.exp(-dt * (follow ? 10 : 2))
      spot.x += (tx - spot.x) * ease
      spot.y += (ty - spot.y) * ease
      spot.power += ((p.pressed && follow ? 1.35 : 1) - spot.power) * (1 - Math.exp(-dt * 6))
      const reach = gap * settings.current.spread * spot.power
      for (const d of dots) {
        const dist2 = (d.x - spot.x) ** 2 + (d.y - spot.y) ** 2
        const target = Math.exp(-dist2 / (2 * reach * reach))
        d.heat += (target - d.heat) * (1 - Math.exp(-dt * 5))
        // the radius rides a spring, so a dot overshoots a little as it swells
        const goal = size * (1 + SWELL * d.heat)
        d.vr += (260 * (goal - d.r) - 16 * d.vr) * dt
        d.r += d.vr * dt
      }
    }

    const draw = () => {
      const data = image.data
      const k = DOWNSCALE
      for (let py = 0; py < sh; py++) {
        const y = py * k + k / 2
        for (let px = 0; px < sw; px++) {
          const x = px * k + k / 2
          // the metaball field, and the heat of the dots weighted by their pull here
          let f = 0
          let h = 0
          for (const d of dots) {
            const dx = x - d.x
            const dy = y - d.y
            const d2 = dx * dx + dy * dy
            if (d2 > d.r * d.r * 9) continue
            // falls off with the fourth power, so cold dots stay apart and only swollen ones meet
            const q = (d.r * d.r) / (d2 + 1)
            const w = q * q
            f += w
            h += w * d.heat
          }
          const o = (py * sw + px) * 4
          const alpha = smoothstep(0.72, 1.12, f)
          if (alpha <= 0) {
            data[o + 3] = 0
            continue
          }
          const heat = h / f
          // the cores run cooler than the rims, so hot dots read as blue rings of yellow
          const core = smoothstep(3, 14, f)
          const t = Math.min(1, Math.max(0, heat * 1.15 - core * 0.38 * (1 - heat)))
          const li = Math.round(t * 255) * 3
          const warm = smoothstep(0.04, 0.32, heat)
          // a magenta glow at the very edge of anything warm
          const rim = (1 - smoothstep(0.9, 1.8, f)) * smoothstep(0.08, 0.4, heat) * 0.75
          for (let c = 0; c < 3; c++) {
            const hot = lut[li + c] + (RIM[c] - lut[li + c]) * rim
            const cold = COLD[c] * (0.86 + 0.14 * (1 - core))
            data[o + c] = cold + (hot - cold) * warm
          }
          data[o + 3] = alpha * 255
        }
      }
      sctx.putImageData(image, 0, 0)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(small, 0, 0, el.width, el.height)
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      step(dt)
      draw()
      if (visible) raf = requestAnimationFrame(frame)
    }

    if (still) {
      // one settled frame, heat in the middle
      for (let i = 0; i < 120; i++) step(1 / 60)
      draw()
      return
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
  }, [cols, rows, size, gap, pad, width, height])

  const locate = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    pointer.current.x = ((event.clientX - box.left) / box.width) * width
    pointer.current.y = ((event.clientY - box.top) / box.height) * height
    pointer.current.inside = true
  }

  return (
    <canvas
      ref={canvas}
      className="thermal"
      style={{ width, height }}
      role="img"
      aria-label="Una rejilla de puntos vista con cámara térmica: donde está el calor, los puntos crecen y se funden."
      onPointerMove={locate}
      onPointerDown={(event) => {
        locate(event)
        pointer.current.pressed = true
      }}
      onPointerUp={() => {
        pointer.current.pressed = false
      }}
      onPointerLeave={() => {
        pointer.current.inside = false
        pointer.current.pressed = false
      }}
    />
  )
}
