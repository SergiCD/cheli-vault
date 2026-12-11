import { useEffect, useMemo, useRef, useState } from 'react'

/*
 * Boarding pass: a paper ticket whose stub tears off along the perforation.
 * Pull the stub and the paper holds at first, the stub hinging open from the
 * top while the torn edge shows; pull far enough and it rips free, follows
 * the pointer and lands a little apart, tilted. Let go early and it springs
 * back into place. Enter or Space tears it too; "Volver a unir" mends it.
 */

const MAIN_W = 268
const STUB_W = 112
const H = 244
const R = 22
/* how far the stub must be pulled before the paper gives, in pixels */
const TEAR_AT = 90
/* where the torn stub comes to rest, relative to where it was */
const REST = { x: 14, y: 12, rot: 7 }

/* the torn edge: the same jagged line on both sides, so they fit back together */
function seam(seed: string, teeth = 22) {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const rand = () => {
    h = (h * 1664525 + 1013904223) >>> 0
    return h / 2 ** 32
  }
  return Array.from({ length: teeth + 1 }, (_, i) => ({
    y: (i / teeth) * H,
    x: i === 0 || i === teeth ? 0 : (rand() - 0.5) * 7,
  }))
}

/* a rounded card with one jagged side: the right on the main part, the left on the stub */
function paperPath(w: number, edge: { x: number; y: number }[], side: 'left' | 'right') {
  if (side === 'right') {
    const down = edge.map((p) => `L ${w + p.x} ${p.y}`).join(' ')
    return `M ${R} 0 H ${w} ${down} L ${w} ${H} H ${R} A ${R} ${R} 0 0 1 0 ${H - R} V ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`
  }
  const up = [...edge]
    .reverse()
    .map((p) => `L ${p.x} ${p.y}`)
    .join(' ')
  return `M 0 0 H ${w - R} A ${R} ${R} 0 0 1 ${w} ${R} V ${H - R} A ${R} ${R} 0 0 1 ${w - R} ${H} H 0 ${up} Z`
}

/* bars of a made-up barcode, the same for the same ticket */
function bars(seed: string) {
  let h = 7
  for (const c of seed) h = (h * 33 + c.charCodeAt(0)) >>> 0
  const out: { x: number; w: number }[] = []
  let x = 0
  while (x < 84) {
    h = (h * 1664525 + 1013904223) >>> 0
    const w = 1 + (h % 3)
    out.push({ x, w })
    x += w + 1 + ((h >> 4) % 3)
  }
  return out
}

interface BoardingPassProps {
  from?: string
  to?: string
  flight?: string
  gate?: string
  boards?: string
  seat?: string
  /** Called when the stub tears off (true) or is mended (false). */
  onTear?: (torn: boolean) => void
}

type Pose = { x: number; y: number; rot: number }

export function BoardingPass({
  from = 'BCN',
  to = 'TYO',
  flight = 'BN 204',
  gate = '12',
  boards = '09:40',
  seat = '3A',
  onTear,
}: BoardingPassProps) {
  const [torn, setTorn] = useState(false)
  const stub = useRef<HTMLDivElement>(null)
  const edge = useMemo(() => seam(flight + seat), [flight, seat])
  const code = useMemo(() => bars(flight + seat + from + to), [flight, seat, from, to])
  // the stub's pose, its speed, and the pose it is heading for
  const motion = useRef({ pose: { x: 0, y: 0, rot: 0 }, vel: { x: 0, y: 0, rot: 0 }, goal: { x: 0, y: 0, rot: 0 } })
  const drag = useRef<{ x: number; y: number; free: boolean } | null>(null)
  const raf = useRef(0)
  const tornRef = useRef(false)

  const paint = (p: Pose) => {
    const el = stub.current
    if (!el) return
    el.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${p.rot.toFixed(2)}deg)`
    // the gap between the halves, so the torn edge only shows once it opens
    el.parentElement?.style.setProperty('--open', Math.min(1, Math.abs(p.rot) / 3 + Math.abs(p.x) / 12).toFixed(3))
  }

  /** Spring the stub to its goal; the loop stops once it is there. */
  const settle = () => {
    cancelAnimationFrame(raf.current)
    const m = motion.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.pose = { ...m.goal }
      m.vel = { x: 0, y: 0, rot: 0 }
      paint(m.pose)
      return
    }
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      let moving = false
      for (const k of ['x', 'y', 'rot'] as const) {
        m.vel[k] += (240 * (m.goal[k] - m.pose[k]) - 17 * m.vel[k]) * dt
        m.pose[k] += m.vel[k] * dt
        if (Math.abs(m.goal[k] - m.pose[k]) > 0.05 || Math.abs(m.vel[k]) > 0.5) moving = true
      }
      paint(m.pose)
      if (drag.current || moving) raf.current = requestAnimationFrame(tick)
      else {
        m.pose = { ...m.goal }
        paint(m.pose)
      }
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const setTornState = (next: boolean) => {
    tornRef.current = next
    setTorn(next)
    onTear?.(next)
  }

  const tear = (kick = true) => {
    setTornState(true)
    const m = motion.current
    m.goal = { ...REST }
    if (kick) m.vel.rot += 90
    settle()
  }

  const mend = () => {
    setTornState(false)
    motion.current.goal = { x: 0, y: 0, rot: 0 }
    settle()
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const p = motion.current.pose
    drag.current = { x: event.clientX - p.x, y: event.clientY - p.y, free: tornRef.current }
    event.currentTarget.setAttribute('data-held', '')
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    const m = motion.current
    if (d.free) {
      // torn: it follows the hand, leaning into the move
      m.goal = { x: dx, y: dy, rot: REST.rot + dx * 0.04 }
    } else {
      // still attached: the paper holds, and the stub hinges open from the top
      const pull = Math.max(0, dx + Math.abs(dy) * 0.5)
      m.goal = { x: pull * 0.06, y: dy * 0.05, rot: Math.min(14, pull * 0.13) }
      if (pull > TEAR_AT) {
        d.free = true
        setTornState(true)
        m.vel.rot += 120
        m.goal = { x: dx, y: dy, rot: REST.rot + dx * 0.04 }
      }
    }
    settle()
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    drag.current = null
    event.currentTarget.removeAttribute('data-held')
    // torn, it lands apart; not torn, the paper pulls it back
    motion.current.goal = tornRef.current ? { ...REST } : { x: 0, y: 0, rot: 0 }
    settle()
  }

  return (
    <div className="bp" data-torn={torn || undefined} style={{ width: MAIN_W + STUB_W }}>
      {/* one shadow for both halves, so the seam does not show while they are joined */}
      <div className="bp-ticket">
        <div className="bp-main" style={{ width: MAIN_W, height: H }}>
          <svg className="bp-paper" width={MAIN_W} height={H} aria-hidden="true">
            <path d={paperPath(MAIN_W, edge, 'right')} />
          </svg>
          <span className="bp-perf" aria-hidden="true" />
          <div className="bp-body">
            <p className="bp-label">Tarjeta de embarque</p>
            <p className="bp-route">
              {from}
              <span className="bp-arrow" aria-label="a">
                →
              </span>
              {to}
            </p>
            <dl className="bp-facts">
              <div>
                <dt>Vuelo</dt>
                <dd>{flight}</dd>
              </div>
              <div>
                <dt>Puerta</dt>
                <dd>{gate}</dd>
              </div>
              <div>
                <dt>Embarque</dt>
                <dd>{boards}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div
          ref={stub}
          className="bp-stub"
          style={{ width: STUB_W, height: H, left: MAIN_W }}
          role="button"
          tabIndex={0}
          aria-pressed={torn}
          aria-label={torn ? `Resguardo arrancado, asiento ${seat}` : `Arranca el resguardo, asiento ${seat}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (torn) mend()
            else tear()
          }}
        >
          <svg className="bp-paper" width={STUB_W} height={H} aria-hidden="true">
            <path d={paperPath(STUB_W, edge, 'left')} />
          </svg>
          <div className="bp-stub-body">
            <p className="bp-label">Asiento</p>
            <p className="bp-seat">{seat}</p>
            <svg className="bp-code" width="84" height="44" viewBox="0 0 84 44" aria-hidden="true">
              {code.map((b) => (
                <rect key={b.x} x={b.x} y="0" width={b.w} height="44" />
              ))}
            </svg>
          </div>
        </div>
      </div>

      <button type="button" className="bp-mend" onClick={mend} tabIndex={torn ? 0 : -1} aria-hidden={!torn}>
        Volver a unir
      </button>
    </div>
  )
}
