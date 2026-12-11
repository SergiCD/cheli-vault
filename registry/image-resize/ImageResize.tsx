import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * Image resize: one square picture and a pill to reframe it as landscape,
 * square or portrait. The frame does not swap size, it springs there: width,
 * height and corners ride one spring with a little overshoot, so the picture
 * stretches past its new shape and settles, while object-fit keeps it
 * cropped from the middle the whole way. Arrow keys move along the pill.
 */

export type ImageRatio = 'landscape' | 'square' | 'portrait'

const RATIOS: { id: ImageRatio; label: string; w: number; h: number }[] = [
  { id: 'landscape', label: 'Horizontal', w: 3, h: 2 },
  { id: 'square', label: 'Cuadrada', w: 1, h: 1 },
  { id: 'portrait', label: 'Vertical', w: 2, h: 3 },
]

/* the long side of each shape; the square sits between so the area barely changes */
const sizeOf = (ratio: ImageRatio, long: number) => {
  const r = RATIOS.find((x) => x.id === ratio) ?? RATIOS[1]
  if (r.w === r.h) return { w: long * 0.84, h: long * 0.84 }
  return r.w > r.h ? { w: long, h: (long * r.h) / r.w } : { w: (long * r.w) / r.h, h: long }
}

interface ImageResizeProps {
  /** A square picture works best; any other is cropped from the middle. */
  image?: string
  alt?: string
  /** The shape it starts in. */
  defaultRatio?: ImageRatio
  /** The long side of the landscape and portrait shapes, in pixels. */
  size?: number
  /** How far it overshoots its new shape: 0 settles straight, 1 wobbles. */
  bounce?: number
  /** Corner radius, in pixels. */
  corner?: number
  onChange?: (ratio: ImageRatio) => void
}

export function ImageResize({
  image = '/img/image-resize.jpg',
  alt = 'Un lirio blanco con pétalos de metal calado',
  defaultRatio = 'square',
  size = 320,
  bounce = 0.5,
  corner = 28,
  onChange,
}: ImageResizeProps) {
  const [ratio, setRatio] = useState<ImageRatio>(defaultRatio)
  const frame = useRef<HTMLDivElement>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  // where the frame is and how fast it is growing, per axis
  const spring = useRef({ ...sizeOf(defaultRatio, size), vw: 0, vh: 0 })
  const raf = useRef(0)

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const goal = sizeOf(ratio, size)
    const s = spring.current
    const paint = () => {
      el.style.width = `${s.w}px`
      el.style.height = `${s.h}px`
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Object.assign(s, goal, { vw: 0, vh: 0 })
      paint()
      return
    }
    // less damping, more overshoot
    const stiffness = 220
    const damping = 27 - Math.min(1, Math.max(0, bounce)) * 20
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      s.vw += (stiffness * (goal.w - s.w) - damping * s.vw) * dt
      s.vh += (stiffness * (goal.h - s.h) - damping * s.vh) * dt
      s.w += s.vw * dt
      s.h += s.vh * dt
      paint()
      const moving = Math.abs(goal.w - s.w) + Math.abs(goal.h - s.h) > 0.2 || Math.abs(s.vw) + Math.abs(s.vh) > 2
      if (moving) raf.current = requestAnimationFrame(step)
      else {
        Object.assign(s, goal, { vw: 0, vh: 0 })
        paint()
      }
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [ratio, size, bounce])

  const pick = (next: ImageRatio, focus = false) => {
    setRatio(next)
    onChange?.(next)
    if (focus) buttons.current[RATIOS.findIndex((r) => r.id === next)]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = RATIOS.findIndex((r) => r.id === ratio)
    const to = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: 2 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    pick(RATIOS[Math.min(2, Math.max(0, to))].id, true)
  }

  const start = sizeOf(defaultRatio, size)
  const active = RATIOS.findIndex((r) => r.id === ratio)

  return (
    <div className="irz" style={{ '--corner': `${corner}px`, '--stage': `${size}px` } as CSSProperties}>
      <div className="irz-stage">
        <div ref={frame} className="irz-frame" style={{ width: start.w, height: start.h }}>
          <img src={image} alt={alt} draggable={false} />
        </div>
      </div>

      <div
        className="irz-pill"
        role="radiogroup"
        aria-label="Formato de la imagen"
        style={{ '--at': active } as CSSProperties}
        onKeyDown={onKeyDown}
      >
        <span className="irz-thumb" aria-hidden="true" />
        {RATIOS.map((r, i) => (
          <button
            key={r.id}
            ref={(el) => {
              buttons.current[i] = el
            }}
            type="button"
            role="radio"
            className={`irz-option irz-${r.id}`}
            aria-checked={ratio === r.id}
            aria-label={r.label}
            tabIndex={ratio === r.id ? 0 : -1}
            onClick={() => pick(r.id)}
          >
            <span className="irz-icon" />
          </button>
        ))}
      </div>
    </div>
  )
}
