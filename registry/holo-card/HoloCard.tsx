import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'

/*
 * Holo card: a collectible card under a holographic film. The film is three
 * layers over any content: an iridescent sheet whose colours slide with the
 * angle, a glitter that only sparkles where the light falls, and a specular
 * glare. A spring eases the card toward the pointer and back to rest, so it
 * never snaps. Our own take on the idea of React Bits' Holo Card, written
 * from scratch; the content is separate so the film fits any card design.
 */

interface HoloCardProps {
  /** What is printed on the card. Defaults to a picture card. */
  children?: ReactNode
  /** Picture for the default card. */
  image?: string
  /** How strong the holographic film is, 0..100. */
  intensity?: number
  /** How far the card leans toward the pointer, in degrees. */
  tilt?: number
  /** A specular light that follows the pointer. */
  glare?: boolean
  /** Sparkles in the film where the light falls. */
  glitter?: boolean
  className?: string
}

/** Pointer state, all as 0..1 fractions; `o` is how lit the film is. */
interface Pose {
  x: number
  y: number
  o: number
}

const REST: Pose = { x: 0.5, y: 0.5, o: 0 }

function PictureCard({ image }: { image: string }) {
  return (
    <div className="holo-picture">
      <img src={image} alt="" draggable={false} />
      <div className="holo-caption">
        <span className="holo-name">Polilla neón</span>
        <span className="holo-number">Nº 12 / 24</span>
      </div>
    </div>
  )
}

export function HoloCard({
  children,
  image = '/img/holo-card.jpg',
  intensity = 70,
  tilt = 14,
  glare = true,
  glitter = true,
  className,
}: HoloCardProps) {
  const root = useRef<HTMLDivElement>(null)
  const target = useRef<Pose>({ ...REST })
  const wake = useRef<() => void>(() => {})
  const touching = useRef(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const now: Pose = { ...REST }
    let raf = 0
    let visible = true
    // without hover (phones), the light drifts on its own while untouched
    const ambient =
      window.matchMedia('(hover: none)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const write = () => {
      el.style.setProperty('--px', now.x.toFixed(4))
      el.style.setProperty('--py', now.y.toFixed(4))
      el.style.setProperty('--lit', now.o.toFixed(4))
    }

    // ease toward the target; stop once there to leave the page idle
    const step = (time: number) => {
      if (ambient && !touching.current) {
        const s = time / 1000
        target.current = { x: 0.5 + Math.sin(s * 0.7) * 0.28, y: 0.5 + Math.sin(s * 0.9 + 1) * 0.22, o: 0.6 }
      }
      const t = target.current
      now.x += (t.x - now.x) * 0.12
      now.y += (t.y - now.y) * 0.12
      now.o += (t.o - now.o) * 0.08
      write()
      const settled = Math.abs(t.x - now.x) < 0.0005 && Math.abs(t.y - now.y) < 0.0005 && Math.abs(t.o - now.o) < 0.002
      raf = (settled && !ambient) || !visible ? 0 : requestAnimationFrame(step)
    }
    wake.current = () => {
      if (!raf && visible) raf = requestAnimationFrame(step)
    }
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake.current()
    })
    watcher.observe(el)
    write()
    wake.current()
    return () => {
      cancelAnimationFrame(raf)
      watcher.disconnect()
      wake.current = () => {}
    }
  }, [])

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    target.current = {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
      o: 1,
    }
    touching.current = true
    root.current?.setAttribute('data-active', '')
    wake.current()
  }

  const rest = () => {
    target.current = { ...REST }
    touching.current = false
    root.current?.removeAttribute('data-active')
    wake.current()
  }

  return (
    <div
      ref={root}
      className={['holo', className].filter(Boolean).join(' ')}
      style={{ '--power': intensity / 100, '--tilt': tilt } as CSSProperties}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={rest}
      onPointerCancel={rest}
    >
      <span className="holo-shadow" aria-hidden="true" />
      <div className="holo-card">
        <div className="holo-content">{children ?? <PictureCard image={image} />}</div>
        <span className="holo-film" aria-hidden="true" />
        {glitter && <span className="holo-glitter" aria-hidden="true" />}
        {glare && <span className="holo-glare" aria-hidden="true" />}
        <span className="holo-edge" aria-hidden="true" />
      </div>
    </div>
  )
}
