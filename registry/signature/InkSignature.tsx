import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { boundsOf, type Dot, draw, lift, nibOf, type Pen, touch } from './ink'

/*
 * Ink signature: a slip of paper to sign with a finger or a mouse. The ink
 * goes down wet, with a shine on it, and dries as you watch. Stop for a moment
 * and the slip closes round your signature into a "Firmado" pill. To repeat
 * it, the line runs back the way it came and gathers into a drop. The slip
 * is paper with a tooth and fibres, and a printed rule marked with a cross.
 */

const W = 300
const H = 184
const PILL = { w: 218, h: 56 }
/** Where the small signature sits in the pill. */
const SMALL = { x: 18, y: 11, w: 78, h: 34 }
const DRY = 1500

interface InkSignatureProps {
  /** How thick the nib is, 0 to 100. */
  pen?: number
  ink?: 'black' | 'blue' | 'violet'
  /** How much it calms a shaky hand, 0 to 100. */
  smooth?: number
  /** How fast the line runs back, 0 to 100. */
  rewind?: number
  /** Radius of the paper's corners, in pixels. */
  corner?: number
  /** Called with the signature, as a transparent PNG, once the slip closes. */
  onSign?: (png: string) => void
}

type Phase = 'blank' | 'inked' | 'signed' | 'back'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function InkSignature({
  pen = 45,
  ink = 'black',
  smooth = 50,
  rewind = 50,
  corner = 28,
  onSign,
}: InkSignatureProps) {
  const [phase, setPhase] = useState<Phase>('blank')
  const sheet = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = useRef({ pen, smooth, rewind, corner })
  const m = useRef({
    raf: 0,
    last: 0,
    strokes: [] as Dot[][],
    pen: null as Pen | null,
    /** Running back: how fast, and how much ink the drop has gathered. */
    back: null as null | { speed: number; drop: number; x: number; y: number },
    /** 0 is the open paper, 1 the pill. */
    fold: { at: 0, speed: 0, goal: 0 },
    small: { x: 0, y: 0, s: 1 },
    timer: 0,
  })

  function paint(now: number) {
    const s = m.current
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || !sheet.current) return
    const fold = s.fold.at
    const shut = Math.min(1, Math.max(0, fold))
    // the paper
    const [w, h] = [mix(W, PILL.w, fold), mix(H, PILL.h, fold)]
    sheet.current.style.width = `${w.toFixed(2)}px`
    sheet.current.style.height = `${h.toFixed(2)}px`
    sheet.current.style.borderRadius = `${mix(set.current.corner, PILL.h / 2, shut).toFixed(2)}px`
    sheet.current.style.setProperty('--fold', shut.toFixed(3))
    // the ink, on its way to its place in the pill
    const scale = mix(1, s.small.s, fold)
    el.style.transform = `translate(${mix(0, s.small.x, fold).toFixed(2)}px, ${mix(0, s.small.y, fold).toFixed(2)}px) scale(${scale.toFixed(4)})`

    const dpr = el.width / W
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.lineCap = 'round'
    const colour = getComputedStyle(el).color
    ctx.strokeStyle = ctx.fillStyle = colour
    // made small, the line keeps some weight
    const bold = 1 + shut * 0.8
    for (const stroke of s.strokes) {
      if (stroke.length === 1) {
        ctx.beginPath()
        ctx.arc(stroke[0].x, stroke[0].y, stroke[0].w * 0.6 * bold, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 1; i < stroke.length; i++) {
        const [a, b] = [stroke[i - 1], stroke[i]]
        ctx.lineWidth = ((a.w + b.w) / 2) * bold
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
    // the shine on what is still wet, up and to the left
    if (!still() && !s.back) {
      ctx.strokeStyle = '#fff'
      for (const stroke of s.strokes) {
        for (let i = 1; i < stroke.length; i++) {
          const [a, b] = [stroke[i - 1], stroke[i]]
          const wet = 1 - (now - b.born) / DRY
          if (wet <= 0 || b.w < 1.6) continue
          ctx.globalAlpha = wet * 0.6
          ctx.lineWidth = b.w * 0.26
          ctx.beginPath()
          ctx.moveTo(a.x - a.w * 0.14, a.y - a.w * 0.17)
          ctx.lineTo(b.x - b.w * 0.14, b.y - b.w * 0.17)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    }
    if (s.back && s.back.drop > 0) {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.arc(s.back.x, s.back.y, s.back.drop, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  /** The line runs back: takes ink off the end into the drop. */
  function runBack(dt: number) {
    const s = m.current
    const { back } = s
    if (!back) return false
    // it starts gently and hurries
    back.speed += dt * (1400 + set.current.rewind * 60)
    let take = Math.ceil(back.speed * dt)
    while (take > 0 && s.strokes.length > 0) {
      const stroke = s.strokes[s.strokes.length - 1]
      const dot = stroke.pop()
      if (dot) {
        back.x = dot.x
        back.y = dot.y
        take--
      }
      if (stroke.length === 0) s.strokes.pop()
    }
    if (s.strokes.length > 0) {
      back.drop += (7.5 - back.drop) * Math.min(1, dt * 7)
      return true
    }
    // all in: the drop dries up
    back.drop -= dt * 42
    if (back.drop > 0) return true
    s.back = null
    setPhase('blank')
    return false
  }

  function wake() {
    const s = m.current
    if (still()) {
      s.fold.at = s.fold.goal
      if (s.back) {
        s.strokes = []
        s.back = null
        setPhase('blank')
      }
      paint(performance.now())
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      let time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 120
      s.last = now
      let moving = false
      while (time > 0) {
        const dt = Math.min(time, 1 / 120)
        const { fold } = s
        fold.speed += ((fold.goal - fold.at) * 210 - fold.speed * 20) * dt
        fold.at += fold.speed * dt
        if (Math.abs(fold.goal - fold.at) < 0.0008 && Math.abs(fold.speed) < 0.01) {
          fold.at = fold.goal
          fold.speed = 0
        } else moving = true
        if (runBack(dt)) moving = true
        time -= dt
      }
      paint(now)
      const newest = s.strokes.at(-1)?.at(-1)
      const wet = newest !== undefined && now - newest.born < DRY
      s.raf = moving || wet || s.pen ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Close the slip round the signature. */
  function sign() {
    const s = m.current
    const box = boundsOf(s.strokes)
    if (!box || s.pen || s.back) return
    const scale = Math.min(SMALL.w / Math.max(1, box.w), SMALL.h / Math.max(1, box.h), 0.6)
    s.small = {
      s: scale,
      x: SMALL.x + (SMALL.w - box.w * scale) / 2 - box.x * scale,
      y: SMALL.y + (SMALL.h - box.h * scale) / 2 - box.y * scale,
    }
    s.fold.goal = 1
    setPhase('signed')
    if (canvas.current) onSign?.(canvas.current.toDataURL('image/png'))
    wake()
  }

  /** Open it again, with the line running back. */
  function again() {
    const s = m.current
    window.clearTimeout(s.timer)
    if (s.back || s.strokes.length === 0) return
    s.fold.goal = 0
    s.back = { speed: 120, drop: 0, x: 0, y: 0 }
    setPhase('back')
    wake()
  }

  useLayoutEffect(() => {
    set.current = { pen, smooth, rewind, corner }
    paint(performance.now())
  }, [pen, smooth, rewind, corner, ink])

  useEffect(() => {
    const s = m.current
    const el = canvas.current
    if (el) {
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      el.width = W * dpr
      el.height = H * dpr
    }
    paint(performance.now())
    // the ink takes its colour from the page, so it follows the theme
    const theme = new MutationObserver(() => paint(performance.now()))
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    return () => {
      theme.disconnect()
      cancelAnimationFrame(s.raf)
      s.raf = 0
      window.clearTimeout(s.timer)
    }
  }, [])

  const place = (event: { clientX: number; clientY: number }) => {
    const box = sheet.current?.getBoundingClientRect()
    return [event.clientX - (box?.left ?? 0), event.clientY - (box?.top ?? 0)] as const
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (event.button !== 0 || s.pen || s.back || phase === 'signed') return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    window.clearTimeout(s.timer)
    const [x, y] = place(event)
    const started = touch(x, y, event.timeStamp, nibOf(set.current.pen, set.current.smooth))
    s.pen = started.pen
    s.strokes.push([started.dot])
    setPhase('inked')
    wake()
  }

  const onPointerMove = (event: PointerEvent) => {
    const s = m.current
    const stroke = s.strokes.at(-1)
    if (!s.pen || !stroke) return
    const nib = nibOf(set.current.pen, set.current.smooth)
    // a fast hand sends several points between two frames
    const all = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const e of all.length > 0 ? all : [event]) stroke.push(...draw(s.pen, ...place(e), e.timeStamp, nib))
    wake()
  }

  const onPointerUp = () => {
    const s = m.current
    const stroke = s.strokes.at(-1)
    if (!s.pen || !stroke) return
    lift(s.pen, stroke)
    s.pen = null
    window.clearTimeout(s.timer)
    // a stray dot is not a signature
    const ink = s.strokes.reduce((n, one) => n + one.length, 0)
    if (ink > 40) s.timer = window.setTimeout(sign, 1300)
    wake()
  }

  return (
    <div className="slip">
      <div
        ref={sheet}
        className="slip-paper"
        data-phase={phase}
        style={{ '--corner': `${corner}px` } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="slip-line" aria-hidden="true">
          Firma aquí
        </span>
        <canvas
          ref={canvas}
          className="slip-ink"
          data-ink={ink}
          role="img"
          aria-label={phase === 'blank' || phase === 'back' ? 'Espacio para firmar, vacío' : 'Tu firma'}
        />
        <button
          type="button"
          className="slip-again"
          tabIndex={phase === 'inked' ? 0 : -1}
          aria-hidden={phase !== 'inked'}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={again}
        >
          Repetir
        </button>
        <button
          type="button"
          className="slip-done"
          tabIndex={phase === 'signed' ? 0 : -1}
          aria-hidden={phase !== 'signed'}
          aria-label="Firmado. Volver a firmar"
          onClick={again}
        >
          Firmado
          <svg viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="11" cy="11" r="11" />
            <path d="M6.4 11.4l3.1 3.1 6.2-6.6" pathLength="1" />
          </svg>
        </button>
      </div>
      <p className="slip-live" aria-live="polite">
        {phase === 'signed' ? 'Firmado' : ''}
      </p>
    </div>
  )
}
