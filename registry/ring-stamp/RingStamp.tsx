import { useEffect, useId, useRef, useState } from 'react'

/*
 * Ring stamp: a round seal whose text runs around a ring that turns without
 * end. Hovering speeds it up, scrolling the page spins it with (or against)
 * the scroll, and it eases back to its own pace. A click pauses it. From the
 * Unta'l bakery site, rebuilt without GSAP: the text is fitted to the whole
 * circumference, so the loop closes with no gap.
 */

const SIZE = 240
const C = SIZE / 2
const R = 92
/* the picture fits inside the dotted inner ring */
const IMG = 2 * (R - 22)

interface RingStampProps {
  /** The words around the ring; end with " · " so the join does not show. */
  text?: string
  /** Seconds for one full turn at rest. */
  speed?: number
  /** How many times faster it turns on hover. */
  boost?: number
  /** Ink colour. */
  color?: string
  /** A picture for the middle of the seal; leave it empty for the star and monogram. */
  image?: string
}

export function RingStamp({
  text = 'SERGI CANTERO DIAZ · FRONTEND DEVELOPER · ',
  speed = 20,
  boost = 4,
  color = '#17181a',
  image = '/img/ring-stamp.png',
}: RingStampProps) {
  const ring = useRef<SVGGElement>(null)
  const hover = useRef(false)
  // kept across re-renders, so changing a prop or pausing never jumps the ring
  const angle = useRef(0)
  const [paused, setPaused] = useState(false)
  const id = useId()
  const path = `${id}-ring`

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let rate = 1
    let last = performance.now()
    let scrollY = window.scrollY
    let kick = 0
    let frame = 0

    // a scroll gives the ring a push in its direction, which then fades
    const onScroll = () => {
      const dy = window.scrollY - scrollY
      scrollY = window.scrollY
      kick = Math.max(-8, Math.min(8, kick + dy * 0.08))
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const turn = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      const target = paused ? 0 : (hover.current ? boost : 1) + kick
      rate += (target - rate) * Math.min(1, dt / 220)
      kick *= Math.pow(0.9, dt / 16)
      angle.current = (angle.current + (360 / (speed * 1000)) * dt * rate) % 360
      ring.current?.setAttribute('transform', `rotate(${angle.current.toFixed(2)} ${C} ${C})`)
      frame = requestAnimationFrame(turn)
    }
    frame = requestAnimationFrame(turn)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [speed, boost, paused])

  return (
    <button
      type="button"
      className="rst"
      style={{ color }}
      aria-pressed={paused}
      aria-label={
        paused
          ? `Sello «${text.trim()}», en pausa. Pulsa para que gire.`
          : `Sello «${text.trim()}». Pulsa para pararlo.`
      }
      onPointerEnter={() => {
        hover.current = true
      }}
      onPointerLeave={() => {
        hover.current = false
      }}
      onClick={() => setPaused((p) => !p)}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden="true">
        <defs>
          <path id={path} d={`M ${C},${C - R} a ${R},${R} 0 1,1 0,${2 * R} a ${R},${R} 0 1,1 0,${-2 * R}`} />
        </defs>
        <circle cx={C} cy={C} r={C - 4} className="rst-edge" />
        <circle cx={C} cy={C} r={R - 18} className="rst-inner" />
        <g ref={ring}>
          <text className="rst-text">
            {/* stretched to the whole circumference, so the loop closes exactly */}
            <textPath href={`#${path}`} textLength={2 * Math.PI * R - 1} lengthAdjust="spacing">
              {text}
            </textPath>
          </text>
        </g>
        <g className="rst-core">
          {image ? (
            <image
              href={image}
              x={C - IMG / 2}
              y={C - IMG / 2}
              width={IMG}
              height={IMG}
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <>
              <path
                className="rst-star"
                d={`M ${C} ${C - 44} L ${C + 9} ${C - 9} L ${C + 44} ${C} L ${C + 9} ${C + 9} L ${C} ${C + 44} L ${C - 9} ${C + 9} L ${C - 44} ${C} L ${C - 9} ${C - 9} Z`}
              />
              <text x={C} y={C + 7} className="rst-mono">
                CV
              </text>
            </>
          )}
        </g>
      </svg>
    </button>
  )
}
