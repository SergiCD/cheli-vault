import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { bender, fibres, FLAT, H, mainPath, perforation, stubOutline, STUB_W, toHole, toPath } from './paper'

/*
 * Boarding pass: a paper ticket whose stub tears off along its holes. Pull
 * and the paper holds for a moment, then gives a bridge at a time from the end
 * you took it by; the loose part curls away while the rest stays flat, and the
 * last fibres stretch before they let go. Stop halfway and it stays half torn.
 * Once off, the stub hangs from your hand; drop or throw it and it flutters
 * down like a leaf and is gone. What is left slides to the middle, can be
 * picked up at any time, and prints a new stub. Enter or Space tears it too.
 */

const MAIN_W = 268
const WIDTH = MAIN_W + STUB_W
/* pixels of pull before the paper gives, and from there to the end of the seam */
const HOLDS = 14
const TEARS = 120
/* past this much of the seam the rest goes in one go */
const GIVES = 0.78
const FALL_S = 1.15
/* what the ticket turns about when it is moved whole, from the stub's corner */
const PIVOT = { x: WIDTH / 2 - MAIN_W, y: H / 2 }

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
  /** Called when the stub tears off (true) and when a new one is printed (false). */
  onTear?: (torn: boolean) => void
}

/** attached → free (in the hand) → falling → gone → printing → attached */
type Phase = 'attached' | 'free' | 'falling' | 'gone' | 'printing'

/** A value on a spring. */
interface Spring {
  at: number
  v: number
}

const spring = (at = 0): Spring => ({ at, v: 0 })
const clamp = (n: number, most: number) => Math.min(most, Math.max(-most, n))

interface Grab {
  /** Only the pointer that took it can move it or let go. */
  pointer: number
  part: 'stub' | 'main'
  /** Where the press began and where the pointer is now. */
  x0: number
  y0: number
  x: number
  y: number
  /** How torn it already was, and the spot of the stub under the pointer. */
  torn: number
  u: number
  v: number
}

const start = () => ({
  phase: 'attached' as Phase,
  torn: 0,
  broken: new Set<number>(),
  from: 1 as 1 | -1,
  held: 1,
  angle: spring(),
  curl: spring(),
  // the middle of the stub once it is off
  x: spring(),
  y: spring(),
  // the main part, and the stub sliding out from behind it
  main: { x: spring(), y: spring(), angle: spring() },
  slide: spring(),
  // seconds it has been falling, and which way it swings first
  fall: 0,
  sway: 1,
  // pixels the keyboard has pulled, or -1
  pull: -1,
  raf: 0,
  last: 0,
})

export function BoardingPass({
  from = 'BCN',
  to = 'TYO',
  flight = 'BN 204',
  gate = '12',
  boards = '09:40',
  seat = '3A',
  onTear,
}: BoardingPassProps) {
  const [phase, setPhase] = useState<Phase>('attached')
  const root = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLDivElement>(null)
  const stub = useRef<HTMLDivElement>(null)
  const paper = useRef<SVGPathElement>(null)
  const join = useRef<SVGPathElement>(null)
  const print = useRef<HTMLDivElement>(null)
  const again = useRef<HTMLButtonElement>(null)

  const edge = useMemo(() => perforation(flight + seat), [flight, seat])
  const outline = useMemo(() => stubOutline(edge), [edge])
  const code = useMemo(() => bars(flight + seat + from + to), [flight, seat, from, to])
  const flat = useMemo(() => {
    const place = bender(FLAT)
    return { main: mainPath(MAIN_W, edge), stub: toPath(outline), join: fibres(edge, place, new Set()) }
  }, [edge, outline])

  const s = useRef(start())
  const grab = useRef<Grab | null>(null)
  const props = useRef({ edge, outline, onTear })

  /** Draws the ticket as it is right now. */
  const paint = useCallback(() => {
    const m = s.current
    const { edge, outline } = props.current
    const whole = `translate(${m.main.x.at.toFixed(2)}px, ${m.main.y.at.toFixed(2)}px) rotate(${m.main.angle.at.toFixed(4)}rad)`
    if (main.current) main.current.style.transform = whole
    const el = stub.current
    if (!el) return
    const off = m.phase === 'free' || m.phase === 'falling'
    const bend = bender({ torn: m.torn, from: m.from, angle: m.angle.at, held: m.held, curl: m.curl.at })
    const middle = bend(STUB_W / 2, H / 2)
    // off, it goes where its middle is; on, it goes with the ticket
    const dx = off ? m.x.at - middle.x : m.slide.at
    const dy = off ? m.y.at - middle.y : 0
    const place = (u: number, v: number) => {
      const p = bend(u, v)
      return { x: p.x + dx, y: p.y + dy, angle: p.angle }
    }
    el.style.transform = off ? 'none' : whole
    paper.current?.setAttribute('d', toPath(outline.map((p) => place(p.x, p.y))))
    join.current?.setAttribute('d', m.phase === 'attached' ? fibres(edge, place, m.broken) : '')
    // each printed line rides the curve at its own height
    for (const line of print.current?.children ?? []) {
      const box = line as HTMLElement
      const u = box.offsetLeft + box.offsetWidth / 2
      const v = box.offsetTop + box.offsetHeight / 2
      const p = place(u, v)
      box.style.transform = `translate(${(p.x - u).toFixed(2)}px, ${(p.y - v).toFixed(2)}px) rotate(${p.angle.toFixed(4)}rad)`
    }
    const gone = m.phase === 'falling' ? Math.min(1, Math.max(0, (m.fall / FALL_S - 0.35) / 0.65)) : 0
    el.style.opacity = m.phase === 'gone' ? '0' : (1 - gone * gone).toFixed(3)
    el.style.filter = gone > 0 ? `blur(${(gone * gone * 7).toFixed(2)}px)` : ''
  }, [])

  const wake = useCallback(() => {
    const m = s.current
    if (m.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const go = (next: Phase) => {
      m.phase = next
      setPhase(next)
    }
    let moving = false
    const pull = (p: Spring, goal: number, k: number, c: number, dt: number, close = 0.05) => {
      if (still) {
        p.at = goal
        p.v = 0
        return
      }
      p.v += (k * (goal - p.at) - c * p.v) * dt
      p.at += p.v * dt
      if (Math.abs(goal - p.at) > close || Math.abs(p.v) > close * 12) moving = true
      else Object.assign(p, { at: goal, v: 0 })
    }

    /** The last bridge goes: hand the stub over from the ticket to the air. */
    const part = () => {
      const middle = bender({ torn: H, from: m.from, angle: m.angle.at, held: 1, curl: m.curl.at })(STUB_W / 2, H / 2)
      const a = m.main.angle.at
      const rx = middle.x - PIVOT.x
      const ry = middle.y - PIVOT.y
      m.torn = H
      m.x = { at: PIVOT.x + rx * Math.cos(a) - ry * Math.sin(a) + m.main.x.at, v: 90 }
      m.y = { at: PIVOT.y + rx * Math.sin(a) + ry * Math.cos(a) + m.main.y.at, v: 0 }
      m.angle.at += a
      // the ticket jumps back as the paper lets go
      m.main.x.v -= 160
      m.main.angle.v -= 0.5
      go('free')
      props.current.onTear?.(true)
    }

    const drop = () => {
      m.fall = 0
      m.sway = m.x.v < 0 ? -1 : 1
      m.x.v = clamp(m.x.v, 900)
      m.y.v = clamp(m.y.v, 900)
      go('falling')
    }

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - m.last) / 1000)
      m.last = now
      moving = false
      const hand = grab.current
      const mine = hand?.part === 'stub' ? hand : null
      const ease = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate))

      let mx = 0
      let my = 0
      let ma = 0

      if (m.phase === 'attached') {
        let reach = 0
        let drift = 0
        if (mine) {
          drift = mine.y - mine.y0
          reach = Math.max(0, mine.x - mine.x0 + Math.abs(drift) * 0.35)
        } else if (m.pull >= 0) {
          m.pull += dt * 420
          reach = m.pull
        }
        const base = mine ? mine.torn : 0
        let goal = reach > HOLDS ? toHole(base + ((reach - HOLDS) / TEARS) * H) : 0
        if (goal > H * GIVES) goal = H
        else if (still) goal = 0
        // torn is torn: it only ever goes on
        if (goal > m.torn) {
          m.torn += (goal - m.torn) * ease(goal === H ? 13 : 18)
          moving = true
        }
        // let go halfway, it stays a little ajar
        const open = reach > 0 ? Math.min(0.52, reach * 0.0042) : (m.torn / H) * 0.07
        pull(m.angle, still ? 0 : open * m.from, 230, 19, dt, 0.002)
        pull(m.curl, 0, 200, 16, dt, 0.002)
        // the whole ticket gives a little towards the hand
        mx = Math.min(12, reach * 0.09)
        my = clamp(drift * 0.06, 8)
        ma = Math.min(0.03, reach * 0.0003) * m.from
        if (m.torn > H - 3) part()
        if (m.pull >= 0) moving = true
      }

      if (m.phase === 'free') {
        m.held += (0 - m.held) * ease(9)
        const lean = clamp(0.1 * m.from + m.x.v * 0.0005, 0.6)
        pull(m.angle, still ? 0 : lean, 120, 11, dt, 0.002)
        pull(m.curl, still ? 0 : clamp(m.x.v * -0.0007 + m.y.v * 0.0003, 0.7), 150, 9, dt, 0.002)
        if (mine) {
          // the spot you took it by goes to the pointer
          const bend = bender({ torn: H, from: m.from, angle: m.angle.at, held: m.held, curl: m.curl.at })
          const held = bend(mine.u, mine.v)
          const middle = bend(STUB_W / 2, H / 2)
          pull(m.x, mine.x + middle.x - held.x, 420, 34, dt)
          pull(m.y, mine.y + middle.y - held.y, 420, 34, dt)
        } else {
          if (m.pull >= 0) Object.assign(m, { pull: -1, x: { at: m.x.at, v: 190 }, y: { at: m.y.at, v: -150 } })
          drop()
        }
        moving = true
      }

      if (m.phase === 'falling') {
        m.fall += dt * (still ? 4 : 1)
        if (!still) {
          // a leaf: it swings from side to side, slower down the more it lies flat
          const beat = m.fall * 7.2
          const swing = Math.sin(beat) * m.sway
          m.x.v += (Math.cos(beat) * m.sway * 620 - m.x.v * 2.6) * dt
          m.y.v += (1150 - Math.abs(swing) * 420 - m.y.v * 2.9) * dt
          m.x.at += m.x.v * dt
          m.y.at += m.y.v * dt
          m.held += (0 - m.held) * ease(9)
          pull(m.angle, swing * 0.62, 46, 6, dt, 0.002)
          pull(m.curl, Math.cos(beat) * m.sway * 0.75, 70, 7, dt, 0.002)
        }
        if (m.fall >= FALL_S) go('gone')
        moving = true
      }

      if (m.phase === 'printing') {
        pull(m.slide, 0, 130, 23, dt, 0.2)
        if (m.slide.at > -1) {
          // it clicks in and nudges the ticket along
          m.slide = spring()
          m.main.x.v += 60
          go('attached')
          props.current.onTear?.(false)
          moving = true
        }
      }

      // what is left of the ticket sits in the middle
      if (m.phase === 'falling' || m.phase === 'gone') mx = STUB_W / 2
      if (hand?.part === 'main') {
        mx += hand.x - hand.x0
        my += hand.y - hand.y0
        ma = clamp(m.main.x.v * 0.00022, 0.16)
        moving = true
      }
      const stiff = hand?.part === 'main' ? 380 : 150
      const damp = hand?.part === 'main' ? 30 : 16
      pull(m.main.x, mx, stiff, damp, dt)
      pull(m.main.y, my, stiff, damp, dt)
      pull(m.main.angle, still ? 0 : ma, 140, 13, dt, 0.0008)

      paint()
      m.raf = moving || mine ? requestAnimationFrame(step) : 0
    }
    m.last = performance.now()
    m.raf = requestAnimationFrame(step)
  }, [paint])

  useEffect(() => {
    props.current = { edge, outline, onTear }
    paint()
  }, [edge, outline, onTear, paint])

  useEffect(() => {
    const m = s.current
    return () => {
      cancelAnimationFrame(m.raf)
      m.raf = 0
    }
  }, [])

  // the stub you could press is gone: whoever used the keyboard goes on from the button
  useEffect(() => {
    if (phase === 'gone' && document.activeElement === stub.current) again.current?.focus()
    if (phase === 'attached' && document.activeElement === again.current) stub.current?.focus()
  }, [phase])

  const reprint = () => {
    const m = s.current
    if (m.phase !== 'gone') return
    Object.assign(m, { torn: 0, broken: new Set(), held: 1, pull: -1, from: 1, angle: spring(), curl: spring() })
    // the new stub waits folded behind the ticket
    m.slide = spring(-STUB_W - 4)
    m.phase = 'printing'
    setPhase('printing')
    wake()
  }

  /** Pointer position, measured from the top of the seam. */
  const locate = (event: React.PointerEvent) => {
    const box = root.current?.getBoundingClientRect()
    if (!box) return { x: 0, y: 0 }
    const zoom = box.width / WIDTH
    return { x: (event.clientX - box.left) / zoom - MAIN_W, y: (event.clientY - box.top) / zoom }
  }

  const take = (part: Grab['part']) => (event: React.PointerEvent<HTMLDivElement>) => {
    const m = s.current
    if (event.button !== 0 || grab.current) return
    if (part === 'stub' && (m.phase !== 'attached' || m.pull >= 0)) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const { x, y } = locate(event)
    const u = Math.min(STUB_W, Math.max(0, x - m.main.x.at))
    const v = Math.min(H, Math.max(0, y - m.main.y.at))
    // it opens from the end you take it by, until it has begun
    if (part === 'stub' && m.torn === 0) m.from = v > H * 0.6 ? -1 : 1
    grab.current = { pointer: event.pointerId, part, x0: x, y0: y, x, y, torn: m.torn, u, v }
    event.currentTarget.setAttribute('data-held', '')
    wake()
  }

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    if (grab.current?.pointer !== event.pointerId) return
    Object.assign(grab.current, locate(event))
    wake()
  }

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (grab.current?.pointer !== event.pointerId) return
    grab.current = null
    event.currentTarget.removeAttribute('data-held')
    wake()
  }

  const gone = phase === 'gone'
  const on = phase === 'attached' || phase === 'printing'

  return (
    <div ref={root} className="bp" data-phase={phase} style={{ width: WIDTH }}>
      {/* one shadow for both halves, so the join does not show while they are one */}
      <div className="bp-ticket" style={{ height: H }}>
        <div
          ref={main}
          className="bp-main"
          style={{ width: MAIN_W, height: H, transformOrigin: `${WIDTH / 2}px ${H / 2}px` }}
          onPointerDown={take('main')}
          onPointerMove={follow}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <svg className="bp-paper" width={MAIN_W} height={H} aria-hidden="true">
            <path d={flat.main} />
          </svg>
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
          style={{ width: STUB_W, height: H, left: MAIN_W, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}
          role="button"
          tabIndex={on ? 0 : -1}
          aria-hidden={gone || undefined}
          aria-label={on ? `Arranca el resguardo, asiento ${seat}` : `Resguardo arrancado, asiento ${seat}`}
          onPointerDown={take('stub')}
          onPointerMove={follow}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            const m = s.current
            if (m.phase !== 'attached' || m.pull >= 0 || grab.current) return
            // carry on from wherever it was already torn to
            m.pull = (m.torn / H) * TEARS
            wake()
          }}
        >
          <svg className="bp-paper" width={STUB_W} height={H} aria-hidden="true">
            <path ref={paper} className="bp-sheet" d={flat.stub} />
            <path ref={join} d={flat.join} />
          </svg>
          <div ref={print} className="bp-stub-body">
            <p className="bp-label">Asiento</p>
            <p className="bp-seat">{seat}</p>
            <div className="bp-code">
              <svg width="84" height="44" viewBox="0 0 84 44" aria-hidden="true">
                {code.map((b) => (
                  <rect key={b.x} x={b.x} y="0" width={b.w} height="44" />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </div>

      <button
        ref={again}
        type="button"
        className="bp-again"
        onClick={reprint}
        tabIndex={gone ? 0 : -1}
        aria-hidden={!gone}
      >
        Nuevo billete
      </button>
    </div>
  )
}
