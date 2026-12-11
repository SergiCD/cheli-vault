import { useEffect, useRef, useState } from 'react'

/*
 * Generate reveal: press the button and a picture develops like a print in a
 * darkroom. It starts as a coarse mosaic that refines block by block, under
 * film grain that fades, while a hairline fills along the bottom and the percentage climbs.
 * Our own take on an AI image "generating" loader, inspired by the idea of
 * Bencho's Generate block; written from scratch, with a different look.
 */

const W = 240
const H = 420
const SRC = '/img/generate-reveal.jpg'
const COARSE = 48

interface GenerateRevealProps {
  /** Seconds from the press to the finished picture. */
  pace?: number
  /** Film grain over the picture while it develops. */
  grain?: boolean
}

type Phase = 'idle' | 'running' | 'done'

export function GenerateReveal({ pace = 5, grain = true }: GenerateRevealProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement | null>(null)
  const frame = useRef(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    const img = new Image()
    img.src = SRC
    image.current = img
    return () => cancelAnimationFrame(frame.current)
  }, [])

  /** Draw the picture as blocks of `block` pixels (1 is the sharp picture). */
  const draw = (block: number) => {
    const c = canvas.current
    const img = image.current
    const ctx = c?.getContext('2d')
    if (!c || !img || !ctx || !img.complete) return
    const dpr = window.devicePixelRatio || 1
    if (c.width !== W * dpr) {
      c.width = W * dpr
      c.height = H * dpr
    }
    // cover-fit: crop the picture to the frame's shape
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight)
    const sw = W / scale
    const sh = H / scale
    const sx = (img.naturalWidth - sw) / 2
    const sy = (img.naturalHeight - sh) / 2
    if (block <= 1) {
      // the finished print, at the screen's full resolution
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height)
      return
    }
    const cols = Math.max(1, Math.ceil(W / block))
    const rows = Math.max(1, Math.ceil(H / block))
    // shrink to a few cells, then blow it back up without smoothing: a mosaic
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows)
    ctx.drawImage(c, 0, 0, cols, rows, 0, 0, c.width, c.height)
  }

  const run = () => {
    cancelAnimationFrame(frame.current)
    const start = performance.now()
    setPhase('running')
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (pace * 1000))
      const eased = 1 - (1 - t) ** 3
      draw(Math.max(1, Math.round(COARSE * (1 - eased) ** 1.6)))
      root.current?.style.setProperty('--t', eased.toFixed(3))
      setPercent(Math.round(eased * 100))
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else setPhase('done')
    }
    const img = image.current
    if (img && !img.complete) img.onload = () => (frame.current = requestAnimationFrame(tick))
    else frame.current = requestAnimationFrame(tick)
  }

  return (
    <div ref={root} className="gen" data-phase={phase} data-grain={grain || undefined} style={{ width: W, height: H }}>
      <canvas ref={canvas} className="gen-canvas" style={{ width: W, height: H }} aria-hidden="true" />
      <span className="gen-grain" aria-hidden="true" />
      {/* a hairline along the bottom, filling as it loads */}
      <span className="gen-line" aria-hidden="true" />
      {phase === 'running' && (
        <span className="gen-count" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          {percent}
          <small>%</small>
        </span>
      )}
      {phase !== 'running' && (
        <button type="button" className="gen-button" onClick={run}>
          {phase === 'done' ? 'Otra vez' : 'Revelar'}
        </button>
      )}
    </div>
  )
}
