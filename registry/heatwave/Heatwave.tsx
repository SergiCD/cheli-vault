import { useEffect, useRef } from 'react'

/*
 * Heatwave: a generative background of heat bands rising from one point, the
 * way a thermal camera sees warm air. Each band is a soft ridge in a heat
 * field; the field runs through a colour map (cold indigo up to hot yellow)
 * and is drawn small, then scaled up, so the bands melt into each other. The
 * pointer warms the field around it and a click sends a ring of heat out.
 * Our own take on the idea of React Bits' Heatwave, written from scratch.
 */

export type HeatwavePalette = 'Aurora' | 'Brasa' | 'Océano'

interface HeatwaveProps {
  /** Colour map, from cold to hot. */
  palette?: HeatwavePalette
  /** How hot the bands run, 0..100. */
  intensity?: number
  /** How fast the bands rise, 0.2..3. */
  speed?: number
  /** How many bands are in the air at once. */
  arcs?: number
  /** Where the bands are born, as fractions of the width and height. */
  origin?: { x: number; y: number }
  /** Warm up under the pointer and send a ring of heat on click. */
  interactive?: boolean
  className?: string
}

/** Colour stops from cold (0) to hot (1). */
const PALETTES: Record<HeatwavePalette, [number, string][]> = {
  Aurora: [
    [0, '#110f18'],
    [0.18, '#2a1f78'],
    [0.32, '#4a3bc4'],
    [0.46, '#8cb4f2'],
    [0.58, '#6d9630'],
    [0.72, '#d6f1e4'],
    [0.86, '#f0cf7c'],
    [1, '#fbe3a0'],
  ],
  Brasa: [
    [0, '#120c0b'],
    [0.2, '#4a1020'],
    [0.38, '#a3203a'],
    [0.54, '#ee5a2a'],
    [0.7, '#ffa94a'],
    [0.86, '#ffe3a1'],
    [1, '#fff6dc'],
  ],
  Océano: [
    [0, '#070d14'],
    [0.2, '#0b2c4a'],
    [0.38, '#11668c'],
    [0.54, '#2fb5c4'],
    [0.7, '#9fe8d8'],
    [0.86, '#effbe9'],
    [1, '#ffffff'],
  ],
}

/** The field is drawn this many times smaller than the screen. */
const DOWNSCALE = 3
const WAVE_LIFE = 1.6

interface Wave {
  x: number
  y: number
  born: number
}

/** 256 RGB triples, the colour map sampled evenly. */
function buildLut(stops: [number, string][]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3)
  const rgb = stops.map(([at, hex]) => [
    at,
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ])
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let k = 0
    while (k < rgb.length - 2 && t > rgb[k + 1][0]) k++
    const [a0, r0, g0, b0] = rgb[k]
    const [a1, r1, g1, b1] = rgb[k + 1]
    const f = Math.min(1, Math.max(0, (t - a0) / (a1 - a0)))
    // smooth the step between stops so no hard rings appear
    const s = f * f * (3 - 2 * f)
    lut[i * 3] = r0 + (r1 - r0) * s
    lut[i * 3 + 1] = g0 + (g1 - g0) * s
    lut[i * 3 + 2] = b0 + (b1 - b0) * s
  }
  return lut
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function Heatwave({
  palette = 'Aurora',
  intensity = 70,
  speed = 1,
  arcs = 6,
  origin = { x: 0.5, y: 0.9 },
  interactive = true,
  className,
}: HeatwaveProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // the loop reads the latest props without restarting
  const settings = useRef({ palette, intensity, speed, arcs, origin, interactive })
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, heat: 0, inside: false })
  const waves = useRef<Wave[]>([])
  const schedule = useRef<() => void>(() => {})
  const restart = useRef<() => void>(() => {})

  useEffect(() => {
    settings.current = { palette, intensity, speed, arcs, origin, interactive }
    schedule.current()
  }, [palette, intensity, speed, arcs, origin, interactive])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    // the small buffer the field is computed in
    const field = document.createElement('canvas')
    const fctx = field.getContext('2d')
    if (!el || !ctx || !fctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let image: ImageData | null = null
    let lutName = settings.current.palette
    let lut = buildLut(PALETTES[lutName])
    let raf = 0
    let visible = true
    // start part-way through so the frame is full on first paint
    let clock = 4
    let last = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = el.clientWidth
      height = el.clientHeight
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      field.width = Math.max(1, Math.ceil(width / DOWNSCALE))
      field.height = Math.max(1, Math.ceil(height / DOWNSCALE))
      image = fctx.createImageData(field.width, field.height)
    }

    const draw = (now: number) => {
      const s = settings.current
      const p = pointer.current
      if (!image) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!still.matches) clock += dt * s.speed
      if (s.palette !== lutName) {
        lutName = s.palette
        lut = buildLut(PALETTES[lutName])
      }

      // ease the hot spot toward the pointer, and its warmth in and out
      p.x += (p.tx - p.x) * 0.12
      p.y += (p.ty - p.y) * 0.12
      p.heat += ((p.inside && s.interactive ? 1 : 0) - p.heat) * 0.06

      const fw = field.width
      const fh = field.height
      const data = image.data
      const power = 0.45 + (s.intensity / 100) * 0.55
      const seconds = now / 1000
      waves.current = waves.current.filter((w) => seconds - w.born < WAVE_LIFE)

      // the bands: radius, thickness and heat of each, worked out once a frame
      const count = Math.max(1, Math.round(s.arcs))
      const bands: { r: number; w: number; h: number }[] = []
      for (let i = 0; i < count; i++) {
        const age = (clock * 0.07 + i / count) % 1
        bands.push({
          r: 0.04 + age * 1.3,
          // thin near the source, broad as they rise
          w: 0.02 + age * 0.058,
          // they warm as they rise, then fade at the edge
          h: smoothstep(0, 0.12, age) * (0.5 + age * 0.48) * (1 - smoothstep(0.8, 1, age)),
        })
      }

      // field units: the ellipse is wider than it is tall
      const ox = s.origin.x * fw
      const oy = s.origin.y * fh
      const sx = fw * 0.8
      const sy = fh * 0.74
      const px = (p.x / width) * fw
      const py = (p.y / height) * fh
      const pr = fh * 0.24
      const live = waves.current.map((w) => ({
        x: (w.x / width) * fw,
        y: (w.y / height) * fh,
        t: (seconds - w.born) / WAVE_LIFE,
      }))

      let i = 0
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++, i += 4) {
          const ex = (x - ox) / sx
          const ey = (oy - y) / sy
          const d0 = Math.hypot(ex, ey) + 1e-6
          // 1 straight up, 0 at the horizon: the bands fade toward their tips
          const tip = smoothstep(0.08, 0.9, ey / d0)
          const along = tip * tip
          // a slow shimmer that bends every band a little
          const d = d0 + Math.sin(ex * 7 + clock * 1.6) * 0.008 + Math.sin(ex * 13 - clock * 2.3) * 0.004

          let v = 0
          if (along > 0) {
            for (const b of bands) {
              const k = (d - b.r) / (b.w * (0.6 + 0.4 * tip))
              if (k > -3 && k < 3) v += b.h * Math.exp(-k * k)
            }
            v *= along
            // a faint glow fills the air the bands have passed through
            v += 0.16 * tip * smoothstep(0.05, 1, d0)
          }

          if (p.heat > 0.01) {
            const dx = x - px
            const dy = y - py
            v += p.heat * 0.28 * Math.exp(-(dx * dx + dy * dy) / (pr * pr)) * (0.3 + v)
          }
          for (const w of live) {
            const k = (Math.hypot(x - w.x, y - w.y) - w.t * fh * 1.3) / (fh * 0.08)
            if (k > -3 && k < 3) v += Math.exp(-k * k) * 0.38 * (1 - w.t) ** 1.5
          }

          const n = Math.min(255, Math.max(0, Math.round(v * power * 255)))
          data[i] = lut[n * 3]
          data[i + 1] = lut[n * 3 + 1]
          data[i + 2] = lut[n * 3 + 2]
          data[i + 3] = 255
        }
      }

      fctx.putImageData(image, 0, 0)
      // scaling the small field up is what melts the bands together
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(field, 0, 0, el.width, el.height)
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
    restart.current = () => {
      clock = 0
      wake()
    }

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
      restart.current = () => {}
    }
  }, [])

  const locate = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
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

  const press = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!settings.current.interactive || (event.target as Element).closest('button')) return
    move(event)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { x, y } = locate(event)
    waves.current.push({ x, y, born: performance.now() / 1000 })
    schedule.current()
  }

  return (
    <div
      className={['heatwave', className].filter(Boolean).join(' ')}
      onPointerMove={move}
      onPointerEnter={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onPointerDown={press}
    >
      <canvas ref={canvas} role="img" aria-label="Bandas de calor que suben desde la parte inferior" />
      <span className="heatwave-grain" aria-hidden="true" />
      <button type="button" className="heatwave-restart" aria-label="Reiniciar" onClick={() => restart.current()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 11a8 8 0 0 0-14.9-3.9M4 5v4h4" />
          <path d="M4 13a8 8 0 0 0 14.9 3.9M20 19v-4h-4" />
        </svg>
      </button>
    </div>
  )
}
