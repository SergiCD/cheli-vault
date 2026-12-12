import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'

/*
 * Ring stamp: a round seal whose text runs around a ring that turns without
 * end. Hovering speeds it up and the picture in the middle leans toward the
 * pointer, its shadow sliding the other way; scrolling the page spins the
 * ring with (or against) the scroll. A click stamps it: the seal presses
 * down and springs back, a ring of ink spreads out and fades, and a ripple
 * lifts the letters one after another around the ring. A long press (or
 * Space) pauses it. From the Unta'l bakery site, rebuilt without GSAP: the
 * text is fitted to the whole circumference, so the loop closes with no gap.
 */

const SIZE = 240
const C = SIZE / 2
const R = 92
/* the picture fits well inside the dotted inner ring */
const IMG = 2 * (R - 38)
/* a press longer than this pauses instead of stamping */
const HOLD_MS = 450
/* how long the letter ripple takes to go round */
const WAVE_MS = 900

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
  const letters = useRef<SVGTextElement>(null)
  const picture = useRef<HTMLImageElement>(null)
  const hover = useRef(false)
  // where the pointer is over the seal, -1..1 on each axis
  const aim = useRef({ x: 0, y: 0 })
  const wave = useRef(-1)
  // kept across re-renders, so changing a prop or pausing never jumps the ring
  const angle = useRef(0)
  const press = useRef({ timer: 0, held: false })
  const [paused, setPaused] = useState(false)
  const [stamps, setStamps] = useState(0)
  const id = useId()
  const path = `${id}-ring`
  const count = [...text].length

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let rate = 1
    let last = performance.now()
    let scrollY = window.scrollY
    let kick = 0
    let frame = 0
    const tilt = { x: 0, y: 0, vx: 0, vy: 0 }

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

      // the picture leans toward the pointer on a spring, its shadow sliding away
      const s = dt / 1000
      const gx = hover.current ? aim.current.x : 0
      const gy = hover.current ? aim.current.y : 0
      tilt.vx += (180 * (gx - tilt.x) - 16 * tilt.vx) * s
      tilt.vy += (180 * (gy - tilt.y) - 16 * tilt.vy) * s
      tilt.x += tilt.vx * s
      tilt.y += tilt.vy * s
      const pic = picture.current
      if (pic) {
        const lift = hover.current ? 1.06 : 1
        pic.style.transform = `perspective(420px) rotateX(${(-tilt.y * 16).toFixed(2)}deg) rotateY(${(tilt.x * 16).toFixed(2)}deg) scale(${lift})`
        pic.style.filter = `drop-shadow(${(-tilt.x * 5).toFixed(1)}px ${(4 - tilt.y * 5).toFixed(1)}px 6px rgb(23 24 26 / 0.22))`
      }

      // the ripple: a bump that runs round the letters, lifting each one outward
      const t = wave.current < 0 ? -1 : (now - wave.current) / WAVE_MS
      if (letters.current && t >= 0) {
        const at = t * (count + 6) - 3
        let prev = 0
        const dy: string[] = []
        for (let i = 0; i < count; i++) {
          const lift = t >= 1 ? 0 : -6 * Math.exp(-((i - at) ** 2) / 4.5)
          dy.push((lift - prev).toFixed(2))
          prev = lift
        }
        letters.current.setAttribute('dy', dy.join(' '))
        if (t >= 1) wave.current = -1
      }
      frame = requestAnimationFrame(turn)
    }
    frame = requestAnimationFrame(turn)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [speed, boost, paused, count])

  const stamp = () => {
    setStamps((n) => n + 1)
    wave.current = performance.now()
  }

  return (
    <button
      type="button"
      className="rst"
      style={{ color, '--img': `${IMG}px` } as CSSProperties}
      data-paused={paused || undefined}
      aria-pressed={paused}
      aria-label={
        paused
          ? `Sello «${text.trim()}», en pausa. Pulsa para sellar; mantén pulsado o Espacio para que gire.`
          : `Sello «${text.trim()}». Pulsa para sellar; mantén pulsado o Espacio para pararlo.`
      }
      onPointerEnter={() => {
        hover.current = true
      }}
      onPointerLeave={() => {
        hover.current = false
        window.clearTimeout(press.current.timer)
      }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        aim.current.x = ((event.clientX - box.left) / box.width) * 2 - 1
        aim.current.y = ((event.clientY - box.top) / box.height) * 2 - 1
      }}
      onPointerDown={() => {
        press.current.held = false
        window.clearTimeout(press.current.timer)
        press.current.timer = window.setTimeout(() => {
          press.current.held = true
          setPaused((p) => !p)
        }, HOLD_MS)
      }}
      onPointerUp={() => window.clearTimeout(press.current.timer)}
      onClick={() => {
        if (press.current.held) {
          press.current.held = false
          return
        }
        stamp()
      }}
      onKeyDown={(event) => {
        if (event.key !== ' ') return
        event.preventDefault()
        setPaused((p) => !p)
      }}
    >
      <span key={stamps} className="rst-body" data-stamped={stamps > 0 || undefined}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden="true">
          <defs>
            <path id={path} d={`M ${C},${C - R} a ${R},${R} 0 1,1 0,${2 * R} a ${R},${R} 0 1,1 0,${-2 * R}`} />
          </defs>
          {/* the ink a stamp leaves, spreading out and fading */}
          {stamps > 0 && <circle cx={C} cy={C} r={C - 4} className="rst-ink" />}
          <circle cx={C} cy={C} r={C - 4} className="rst-edge" />
          <circle cx={C} cy={C} r={R - 18} className="rst-inner" />
          <g ref={ring}>
            <text ref={letters} className="rst-text">
              {/* stretched to the whole circumference, so the loop closes exactly */}
              <textPath href={`#${path}`} textLength={2 * Math.PI * R - 1} lengthAdjust="spacing">
                {text}
              </textPath>
            </text>
          </g>
          {!image && (
            <g className="rst-core">
              <path
                className="rst-star"
                d={`M ${C} ${C - 44} L ${C + 9} ${C - 9} L ${C + 44} ${C} L ${C + 9} ${C + 9} L ${C} ${C + 44} L ${C - 9} ${C + 9} L ${C - 44} ${C} L ${C - 9} ${C - 9} Z`}
              />
              <text x={C} y={C + 7} className="rst-mono">
                CV
              </text>
            </g>
          )}
        </svg>
        {image && <img ref={picture} className="rst-picture" src={image} alt="" draggable={false} />}
      </span>
    </button>
  )
}
