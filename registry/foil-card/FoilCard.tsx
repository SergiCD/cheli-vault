import { type CSSProperties, useRef, useState } from 'react'

/*
 * Foil card: a trading card under a holographic sheet. The pointer tilts it
 * and moves a light across it; on leave, typed custom properties
 * (`@property` in FoilCard.css) let the light ease back to rest by itself.
 * From the case cover of the Ocarina of Time landing, rebuilt for React.
 */

const SRC = '/img/ghost-krill-card.jpg'

interface FoilCardProps {
  /** How far the card leans toward the pointer, in degrees. */
  tilt?: number
  /** How strong the light and the foil are, 0..100. */
  shine?: number
  /** Silver foil, or a rainbow holo on top of it. */
  finish?: 'Plata' | 'Arcoíris'
}

export function FoilCard({ tilt = 18, shine = 70, finish = 'Arcoíris' }: FoilCardProps) {
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const [active, setActive] = useState(false)

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = root.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const px = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    const py = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height))
    setActive(true)
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
      el.style.setProperty('--ry', `${((px - 0.5) * tilt).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${((0.5 - py) * tilt * 0.75).toFixed(2)}deg`)
      el.style.setProperty('--o', '1')
    })
  }

  const rest = () => {
    const el = root.current
    if (!el) return
    cancelAnimationFrame(frame.current)
    setActive(false)
    for (const name of ['--mx', '--my', '--rx', '--ry', '--o']) el.style.removeProperty(name)
  }

  return (
    <div
      ref={root}
      className="foil"
      data-active={active || undefined}
      data-finish={finish === 'Arcoíris' ? 'rainbow' : 'silver'}
      style={{ '--shine': shine / 100 } as CSSProperties}
      onPointerMove={follow}
      onPointerLeave={rest}
      onPointerCancel={rest}
      role="img"
      aria-label="Carta Mr. Ghost Krill con lámina holográfica"
    >
      <span className="foil-shadow" aria-hidden="true" />
      <div className="foil-card">
        <img className="foil-art" src={SRC} alt="" draggable={false} />
        {/* the sheet only covers the illustration, not the card's frame */}
        <div className="foil-window" aria-hidden="true">
          <span className="foil-sheen" />
          <span className="foil-rainbow" />
          <span className="foil-grain" />
        </div>
        <span className="foil-glare" aria-hidden="true" />
      </div>
    </div>
  )
}
