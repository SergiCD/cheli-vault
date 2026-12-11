import { useEffect, useRef } from 'react'

/*
 * Wobble lens: a round glass that magnifies the photo under it. It chases the
 * pointer on a spring, so it overshoots and bounces back when it arrives, and
 * it stretches along the way it moves, like a drop of water. On leave it
 * floats back to the middle.
 */

const SIZE = 380
const SRC = '/img/wobble-lens.jpg'

interface WobbleLensProps {
  /** How much the lens magnifies. */
  zoom?: number
  /** The lens's diameter, in pixels. */
  size?: number
  /** How much it stretches and bounces, 0..100. */
  wobble?: number
}

export function WobbleLens({ zoom = 1.6, size = 140, wobble = 60 }: WobbleLensProps) {
  const lens = useRef<HTMLDivElement>(null)
  const target = useRef({ x: SIZE / 2, y: SIZE * 0.62 })
  // The props are read by the running spring, so it never restarts.
  const settings = useRef({ zoom, size, wobble })
  useEffect(() => {
    settings.current = { zoom, size, wobble }
  }, [zoom, size, wobble])

  useEffect(() => {
    const p = { ...target.current }
    const v = { x: 0, y: 0 }
    let frame = 0
    const step = () => {
      const { zoom: z, size: s, wobble: w } = settings.current
      const bounce = w / 100
      // a spring: the softer the wobble, the less it overshoots
      v.x = (v.x + (target.current.x - p.x) * 0.09) * (0.86 - bounce * 0.08)
      v.y = (v.y + (target.current.y - p.y) * 0.09) * (0.86 - bounce * 0.08)
      p.x += v.x
      p.y += v.y
      const speed = Math.hypot(v.x, v.y)
      const angle = Math.atan2(v.y, v.x)
      const stretch = 1 + Math.min(speed * 0.018 * bounce, 0.4)
      const el = lens.current
      if (el) {
        el.style.width = `${s}px`
        el.style.height = `${s}px`
        el.style.transform =
          `translate(${(p.x - s / 2).toFixed(2)}px, ${(p.y - s / 2).toFixed(2)}px) ` +
          `rotate(${angle}rad) scale(${stretch.toFixed(3)}, ${(1 / stretch).toFixed(3)}) rotate(${-angle}rad)`
        // the picture inside is the same photo, larger, lined up under the lens
        el.style.backgroundSize = `${SIZE * z}px ${SIZE * z}px`
        el.style.backgroundPosition = `${(s / 2 - p.x * z).toFixed(1)}px ${(s / 2 - p.y * z).toFixed(1)}px`
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [])

  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    target.current = {
      x: Math.min(SIZE, Math.max(0, e.clientX - box.left)),
      y: Math.min(SIZE, Math.max(0, e.clientY - box.top)),
    }
  }

  return (
    <div
      className="wlens"
      style={{ width: SIZE, height: SIZE }}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={() => {
        target.current = { x: SIZE / 2, y: SIZE * 0.62 }
      }}
      role="img"
      aria-label="Un perro blanco tumbado en un prado, con una lupa que sigue al cursor"
    >
      <img src={SRC} alt="" draggable={false} />
      <div ref={lens} className="wlens-glass" style={{ backgroundImage: `url(${SRC})` }}>
        <span className="wlens-rim" />
      </div>
    </div>
  )
}
