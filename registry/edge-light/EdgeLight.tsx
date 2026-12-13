import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { lengthOf, rimOf, ripple, wayTo } from './rim'

/*
 * Edge light: a card to choose, with a light that lives in its edge. It runs
 * round to stay next to the cursor, stretching as it goes, and the edge is
 * elastic: it swells under the light and ripples behind it. Choosing the card
 * splits the light in two, each half races round its side and they crash at
 * the far end; the edge stays lit for as long as the card is chosen.
 */

const W = 272
const H = 232
const R = 38
/* room around the card for the swelling and the glow */
const ROOM = 44
const COUNT = 240
const LENGTH = lengthOf(W, H, R)
const STEP = LENGTH / COUNT
const RIM = rimOf(W, H, R, COUNT)
/* out of the canvas */
const FAR = 1000
/* where it sleeps: the middle of the top */
const HOME = (W - 2 * R) / 2

interface EdgeLightProps {
  title?: string
  price?: string
  per?: string
  note?: ReactNode
  /** Whether it starts chosen. */
  chosen?: boolean
  /** The colour of the light. */
  color?: string
  /** How far the edge swells, in pixels. */
  swell?: number
  onChoose?: (chosen: boolean) => void
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v: number) => v * v * (3 - 2 * v)

/** The point of the edge closest to a spot on the card, as a distance along it. */
function closest(x: number, y: number) {
  let best = 0
  let near = Infinity
  RIM.forEach((p, i) => {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2
    if (d < near) {
      near = d
      best = i
    }
  })
  return { along: best * STEP, away: Math.sqrt(near) }
}

export function EdgeLight({
  title = 'Estudio',
  price = '12 €',
  per = 'al mes',
  note = 'Proyectos sin límite y copias de seguridad cada noche.',
  chosen = false,
  color = '#ff7a1a',
  swell = 9,
  onChoose,
}: EdgeLightProps) {
  const [on, setOn] = useState(chosen)
  const [told, setTold] = useState(chosen)
  if (told !== chosen) {
    setTold(chosen)
    setOn(chosen)
  }
  const root = useRef<HTMLDivElement>(null)
  const shape = useRef<SVGPathElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = useRef({ color, swell, on })

  const m = useRef({
    raf: 0,
    /** Where the light is and where it is wanted, as distances along the edge. */
    pos: HOME,
    speed: 0,
    goal: HOME,
    /** How bright it is: an ember asleep, 1 with the cursor on the edge. */
    glow: 0.34,
    want: 0.34,
    /** How much of the edge is lit, from 0 to 1, how fast that grows, and from where. */
    lit: chosen ? 1 : 0,
    run: 0,
    from: HOME,
    flash: 0,
    at: new Float32Array(COUNT),
    vel: new Float32Array(COUNT),
    push: new Float32Array(COUNT),
    /** The whole card, knocked when the two halves meet. */
    size: 1,
    beat: 0,
  })

  function paint() {
    const s = m.current
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !canvas.current || !shape.current) return
    const edge = RIM.map((p, i) => [p.x + p.nx * s.at[i], p.y + p.ny * s.at[i]] as const)
    const line = `M${edge.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
    shape.current.setAttribute('d', line)
    if (root.current) root.current.style.setProperty('--size', s.size.toFixed(4))

    // how lit each point of the edge is
    const reach = 46 + Math.min(90, Math.abs(s.speed) * 0.075)
    const lag = Math.sign(s.speed) * Math.min(1, Math.abs(s.speed) / 900)
    const half = (s.lit * LENGTH) / 2
    const bright = RIM.map((_, i) => {
      const off = wayTo(s.pos, i * STEP, LENGTH)
      // running, its tail is longer than its nose
      const far = Math.abs(off) / (reach * (1 - Math.sign(off) * lag * 0.45))
      const bead = far < 1 ? s.glow * (1 - far * far) ** 2 : 0
      if (s.lit <= 0) return bead
      const gone = Math.abs(wayTo(s.from, i * STEP, LENGTH))
      const ring = s.lit >= 1 ? 1 : smooth(clamp((half - gone) / 26 + 0.5))
      // the two heads race brighter than what they leave behind
      const head = s.lit < 1 ? Math.exp(-(((gone - half) / 30) ** 2)) * 0.6 : 0
      return Math.max(bead, ring * (0.46 + s.flash * 0.6) + head)
    })

    const dpr = canvas.current.width / (W + ROOM * 2)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.current.width, canvas.current.height)
    ctx.setTransform(dpr, 0, 0, dpr, ROOM * dpr, ROOM * dpr)

    // a blade along the edge, as thick as it is bright
    const blade = (thick: number) => {
      ctx.beginPath()
      for (let i = 0; i < COUNT; i++) {
        if (bright[i] < 0.02) continue
        const j = (i + 1) % COUNT
        const [a, b] = [bright[i] * thick, bright[j] * thick]
        const [p, q] = [RIM[i], RIM[j]]
        ctx.moveTo(edge[i][0] + p.nx * a, edge[i][1] + p.ny * a)
        ctx.lineTo(edge[j][0] + q.nx * b, edge[j][1] + q.ny * b)
        ctx.lineTo(edge[j][0] - q.nx * b, edge[j][1] - q.ny * b)
        ctx.lineTo(edge[i][0] - p.nx * a, edge[i][1] - p.ny * a)
        ctx.closePath()
      }
      ctx.fill()
    }
    const { color } = set.current
    ctx.fillStyle = color
    ctx.shadowColor = color
    // what it sheds on the face of the card, and a little outside
    ctx.save()
    ctx.clip(new Path2D(line))
    // only the shadow of it: the blade itself is drawn far off the canvas
    ctx.translate(-FAR, 0)
    ctx.shadowOffsetX = FAR * dpr
    ctx.shadowBlur = 70 * dpr
    blade(13)
    ctx.shadowBlur = 22 * dpr
    ctx.globalAlpha = 0.6
    blade(4)
    ctx.restore()
    ctx.shadowBlur = 20 * dpr
    ctx.globalAlpha = 0.75
    blade(1.6)
    ctx.shadowBlur = 5 * dpr
    ctx.globalAlpha = 1
    blade(1.9)
    ctx.shadowBlur = 0
    // white-hot in the middle; on a white card that would only hollow it out
    ctx.fillStyle = '#fff'
    ctx.globalAlpha = getComputedStyle(canvas.current).colorScheme.includes('dark') ? 0.8 : 0.3
    blade(0.95)
  }

  function advance(dt: number, still: boolean) {
    const s = m.current
    const { on, swell } = set.current
    const gap = wayTo(s.pos, s.goal, LENGTH)
    if (still) {
      s.pos = s.goal
      s.glow = s.want
      s.lit = on ? 1 : 0
      s.flash = 0
      return false
    }
    s.speed += (gap * 95 - s.speed * 14.5) * dt
    s.pos = (s.pos + s.speed * dt + LENGTH) % LENGTH
    s.glow += (s.want - s.glow) * Math.min(1, dt * 9)

    // the race: both halves speed up all the way to the crash
    if (on && s.lit < 1) {
      s.run += dt * 5.2
      s.lit += s.run * dt
      if (s.lit >= 1) {
        s.lit = 1
        s.run = 0
        s.flash = 1
        s.beat += 2.1
        // the crash throws the edge out, and the wave comes all the way back
        const hit = s.from + LENGTH / 2
        for (let i = 0; i < COUNT; i++) {
          const off = wayTo(hit, i * STEP, LENGTH)
          s.vel[i] += swell * 64 * Math.exp(-((off / 26) ** 2))
        }
      }
    }
    // let go, the light gathers back into one
    if (!on && s.lit > 0) {
      s.run = 0
      s.lit = Math.max(0, s.lit - dt * (0.5 + s.lit * 3.4))
    }
    s.flash *= Math.exp(-dt * 3.2)
    if (s.flash < 0.004) s.flash = 0
    s.beat += ((1 - s.size) * 320 - s.beat * 15) * dt
    s.size += s.beat * dt

    const half = (s.lit * LENGTH) / 2
    const racing = s.lit > 0 && s.lit < 1
    const lift = clamp((s.glow - 0.34) / 0.66)
    for (let i = 0; i < COUNT; i++) {
      const off = wayTo(s.pos, i * STEP, LENGTH)
      let push = swell * lift * Math.exp(-((off / 30) ** 2))
      if (racing) {
        const gone = Math.abs(wayTo(s.from, i * STEP, LENGTH))
        push = Math.max(push, swell * 1.25 * Math.exp(-(((gone - half) / 22) ** 2)))
      }
      s.push[i] = push
    }
    const waving = ripple(s.at, s.vel, s.push, 11, dt)
    return (
      waving ||
      racing ||
      s.flash > 0 ||
      Math.abs(gap) > 0.1 ||
      Math.abs(s.speed) > 2 ||
      Math.abs(s.want - s.glow) > 0.004 ||
      Math.abs(1 - s.size) > 0.0004 ||
      Math.abs(s.beat) > 0.004
    )
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let before = 0
    const tick = (now: number) => {
      const passed = clamp((now - (before || now - 16)) / 1000, 0.001, 0.034)
      before = now
      const turns = Math.ceil(passed / 0.002)
      let moving = false
      for (let i = 0; i < turns; i++) moving = advance(passed / turns, still)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = (W + ROOM * 2) * dpr
    el.height = (H + ROOM * 2) * dpr
  }, [])

  useLayoutEffect(() => {
    set.current = { color, swell, on }
    paint()
    wake()
    // all three read everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, swell, on])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  /** Send the light to the edge closest to a point of the screen. */
  function follow(x: number, y: number) {
    const box = root.current?.getBoundingClientRect()
    if (!box) return
    const { along, away } = closest(((x - box.left) / box.width) * W, ((y - box.top) / box.height) * H)
    m.current.goal = along
    m.current.want = 1 - 0.4 * clamp(away / 100)
    wake()
  }

  function sleep() {
    m.current.goal = HOME
    m.current.want = 0.34
    wake()
  }

  return (
    <div
      ref={root}
      className="edge"
      style={{ width: W, height: H }}
      data-on={on || undefined}
      onPointerMove={(event) => follow(event.clientX, event.clientY)}
      onPointerDown={(event) => follow(event.clientX, event.clientY)}
      onPointerLeave={sleep}
      onPointerUp={(event) => {
        if (event.pointerType !== 'mouse') sleep()
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <path ref={shape} />
      </svg>
      <canvas ref={canvas} style={{ inset: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} aria-hidden="true" />
      <div className="edge-body">
        <h3>{title}</h3>
        <p className="edge-price">
          <strong>{price}</strong> {per}
        </p>
        <p className="edge-note">{note}</p>
        <button
          type="button"
          aria-pressed={on}
          aria-label={`Elegir ${title}`}
          onFocus={(event) => {
            if (!event.currentTarget.matches(':focus-visible')) return
            const box = event.currentTarget.getBoundingClientRect()
            follow(box.left + box.width / 2, box.bottom + 30)
          }}
          onBlur={sleep}
          onClick={() => {
            const s = m.current
            // it splits where the light is, and gathers back there
            if (!on || s.lit >= 1) s.from = s.pos
            setOn(!on)
            onChoose?.(!on)
          }}
        >
          <span className="edge-word" aria-hidden="true">
            Elegir
          </span>
          <span className="edge-word edge-done" aria-hidden="true">
            <Check strokeWidth={3} /> Elegido
          </span>
        </button>
      </div>
    </div>
  )
}
