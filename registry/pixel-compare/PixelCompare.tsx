import { useEffect, useRef } from 'react'
import { averages, type Blocks, CLEAR, LEVELS, makeBlocks, pieceAt, step } from './blocks'

/*
 * Pixel compare: one photo, big pixels on one side and the sharp picture on
 * the other, and no line between them. Where they meet there is a live band
 * that follows your hand: the big blocks crack into smaller and smaller ones
 * until they are the photo, and go back together when you return. Throw it
 * and it carries on to the edge. The pixels are worked out from the photo, so
 * any picture will do. blocks.ts holds the springs.
 */

const W = 288
const H = 360

interface PixelCompareProps {
  src?: string
  /** Side of the biggest pixels. */
  block?: number
  /** Width of the band where they break up. */
  band?: number
  corner?: number
  /** Name each side in its corner. */
  labels?: boolean
  tags?: [string, string]
  /** What the control is, for screen readers. */
  label?: string
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function PixelCompare({
  src = '/img/pixel-compare.jpg',
  block = 36,
  band = 90,
  corner = 20,
  labels = true,
  tags = ['Píxeles', 'Foto'],
  label = 'Comparar los píxeles con la foto',
}: PixelCompareProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLCanvasElement | null>(null)
  const grid = useRef<{ blocks: Blocks; colours: Float32Array[]; size: number } | null>(null)
  // where the band is and where it is heading, 0 (left) to 1 (right)
  const m = useRef({ at: 0.5, speed: 0, goal: 0.5, raf: 0 })
  // the cursor lifts the blocks around it: where it is, and how strongly
  const hover = useRef({ x: 0, y: 0, lift: 0, over: false })
  const hand = useRef<{ id: number; x: number; t: number; v: number } | null>(null)
  const size = useRef({ block, band })

  /** The band's middle, in px: at either end it leaves the frame altogether. */
  const frontAt = (at: number) => {
    const off = at * 2 - 1
    return at * W + off * Math.abs(off) ** 3 * CLEAR * size.current.band
  }

  function paint() {
    const ctx = canvas.current?.getContext('2d')
    const g = grid.current
    if (!ctx || !g || !photo.current) return
    const { blocks, colours, size: side } = g
    const { x: hx, y: hy, lift } = hover.current
    const dpr = canvas.current!.width / W
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.drawImage(photo.current, 0, 0, W, H)
    const raised: (() => void)[] = []

    /** One block, `from` its parent's colour on the way to its own. */
    const tile = (l: number, i: number, x: number, y: number, s: number, turn: number, from: number, mix: number) => {
      const own = colours[l]
      const up = colours[l - 1]
      const c = [0, 1, 2].map((k) => {
        const to = own[i * 3 + k]
        return up && mix < 1 ? up[from * 3 + k] + (to - up[from * 3 + k]) * mix : to
      })
      const near = lift * Math.max(0, 1 - Math.hypot(x - hx, y - hy) / 70) * (l < 2 ? 1 : 0)
      const draw = () => {
        const wide = s * (1 + near * 0.14)
        // a hair of overlap, so resting blocks show no seams
        const full = turn === 0 && near < 0.01 ? wide + 0.6 : wide
        if (near > 0.01) {
          ctx.fillStyle = `rgb(0 0 0 / ${(near * 0.22).toFixed(3)})`
          ctx.fillRect(x - wide / 2 - 1, y - wide / 2 + near * 5, wide + 2, wide + 1)
        }
        ctx.fillStyle = `rgb(${c.map((v) => Math.round(v + near * 16)).join(' ')})`
        if (turn === 0) ctx.fillRect(x - wide / 2, y - wide / 2 - near * 2, full, full)
        else {
          ctx.save()
          ctx.translate(x, y - near * 2)
          ctx.rotate(turn)
          ctx.fillRect(-wide / 2, -wide / 2, wide, wide)
          ctx.restore()
        }
      }
      if (near > 0.01) raised.push(draw)
      else draw()
    }

    /** A block, or whatever it has broken into. */
    const visit = (
      l: number,
      col: number,
      row: number,
      x: number,
      y: number,
      scale: number,
      turn: number,
      from: number,
      mix: number,
    ) => {
      const { cols, open, nudge } = blocks[l]
      const s = side / (1 << l)
      const i = row * cols + col
      const o = open[i]
      if (l === LEVELS - 1) {
        // the smallest do not split: they shrink away and leave the photo
        const left = scale * (1 - o)
        if (left > 0.02) tile(l, i, x, y, s * Math.min(1, left), o === 0 ? turn : turn + o * 0.8, from, mix)
        return
      }
      if (o < 0.002) {
        tile(l, i, x, y, s * scale, turn, from, mix)
        return
      }
      const half = s / 2
      for (const dy of [-1, 1])
        for (const dx of [-1, 1]) {
          const c = col * 2 + (dx > 0 ? 1 : 0)
          const r = row * 2 + (dy > 0 ? 1 : 0)
          const p = pieceAt(o, dx, dy, nudge[i])
          visit(
            l + 1,
            c,
            r,
            x + (dx * half) / 2 + p.x * half,
            y + (dy * half) / 2 + p.y * half,
            p.scale,
            p.turn,
            i,
            clamp(o),
          )
        }
    }
    const { cols, rows } = blocks[0]
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) visit(0, col, row, (col + 0.5) * side, (row + 0.5) * side, 1, 0, 0, 1)
    for (const draw of raised) draw()

    const el = root.current
    el?.setAttribute('aria-valuenow', String(Math.round(clamp(m.current.at) * 100)))
    el?.toggleAttribute('data-no-left', m.current.at < 0.3)
    el?.toggleAttribute('data-no-right', m.current.at > 0.7)
  }

  /** One loop for the band, the blocks and the lift; it stops when all rest. */
  function wake() {
    const s = m.current
    if (s.raf || !grid.current) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
      last = now
      const g = grid.current!
      // in the hand it keeps right up; let go, it glides
      const [pull, drag] = hand.current ? [900, 60] : [130, 23]
      // in short steps, so a slow screen cannot make the spring shake
      const steps = Math.ceil(dt / 0.006)
      for (let i = 0; i < steps; i++) {
        s.speed += ((s.goal - s.at) * pull - s.speed * drag) * (dt / steps)
        s.at += s.speed * (dt / steps)
      }
      if (still || (Math.abs(s.goal - s.at) < 0.0004 && Math.abs(s.speed) < 0.004)) {
        s.at = s.goal
        s.speed = 0
      }
      const h = hover.current
      const up = h.over && !still ? 1 : 0
      h.lift += (up - h.lift) * (1 - Math.exp(-dt * 11))
      if (Math.abs(up - h.lift) < 0.004) h.lift = up
      const moving = step(g.blocks, frontAt(s.at) / g.size, size.current.band / g.size, dt, still)
      paint()
      s.raf = moving || s.at !== s.goal || h.lift !== up ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const motion = m.current
    const c = canvas.current
    const img = new Image()
    // its pixels are read below, which a photo from another site only allows this way
    img.crossOrigin = 'anonymous'
    size.current = { block, band }
    img.onload = () => {
      if (!c) return
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      c.width = W * dpr
      c.height = H * dpr
      // the photo once, cropped to the frame, to paint from and to average
      const sheet = document.createElement('canvas')
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
      const sharp = Math.max(1, Math.min(dpr, 1 / k))
      sheet.width = Math.round(W * sharp)
      sheet.height = Math.round(H * sharp)
      const ctx = sheet.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      const [w, h] = [img.naturalWidth * k * sharp, img.naturalHeight * k * sharp]
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, (sheet.width - w) / 2, (sheet.height - h) / 2, w, h)
      const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height).data
      const blocks = makeBlocks(Math.ceil(W / block), Math.ceil(H / block))
      photo.current = sheet
      grid.current = {
        blocks,
        colours: averages(pixels, sheet.width, sheet.height, blocks, block * (sheet.width / W)),
        size: block,
      }
      step(blocks, frontAt(motion.at) / block, band / block, 0, true)
      paint()
      wake()
    }
    img.src = src
    return () => {
      img.onload = null
      cancelAnimationFrame(motion.raf)
      motion.raf = 0
    }
    // the rest is read from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, block, band])

  const go = (to: number) => {
    m.current.goal = clamp(to)
    wake()
  }

  /** Where a pointer is, as a fraction of the frame at any scale. */
  const place = (event: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect()
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || hand.current) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const { x } = place(event)
    hand.current = { id: event.pointerId, x, t: performance.now(), v: 0 }
    event.currentTarget.setAttribute('data-held', '')
    go(x)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const { x, y } = place(event)
    if (event.pointerType !== 'touch') {
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1
      Object.assign(hover.current, { x: x * W, y: y * H, over: inside })
      wake()
    }
    const d = hand.current
    if (!d || d.id !== event.pointerId) return
    const now = performance.now()
    const dt = Math.max(1, now - d.t) / 1000
    d.v = d.v * 0.6 + ((x - d.x) / dt) * 0.4
    d.x = x
    d.t = now
    go(x)
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = hand.current
    if (!d || d.id !== event.pointerId) return
    hand.current = null
    event.currentTarget.removeAttribute('data-held')
    // thrown, it carries on to that edge; a hand that stopped first does not throw
    if (event.type === 'pointerup' && performance.now() - d.t < 80 && Math.abs(d.v) > 1.6) go(d.v > 0 ? 1 : 0)
    else wake()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const { goal } = m.current
    const to = {
      ArrowLeft: goal - 0.05,
      ArrowDown: goal - 0.05,
      ArrowRight: goal + 0.05,
      ArrowUp: goal + 0.05,
      PageDown: goal - 0.2,
      PageUp: goal + 0.2,
      Home: 0,
      End: 1,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    go(to)
  }

  return (
    <div
      ref={root}
      className="pxc"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={50}
      style={{ width: W, height: H, borderRadius: corner }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => {
        hover.current.over = false
        wake()
      }}
      onKeyDown={onKeyDown}
    >
      <canvas ref={canvas} className="pxc-canvas" aria-hidden="true" />
      {labels && (
        <>
          <span className="pxc-tag">{tags[0]}</span>
          <span className="pxc-tag pxc-right">{tags[1]}</span>
        </>
      )}
    </div>
  )
}
