import { useEffect, useRef, useState } from 'react'

/*
 * Generate reveal: press the button and a picture is "generated" the way a
 * diffusion model works. It starts as boiling coloured noise over a heavy
 * blur, and is cleaned up in a dozen small denoising steps, each one easing
 * in, so it reads as iterations rather than a fade: the noise thins, the
 * blur lifts, the colour comes in. The percentage climbs in the middle and
 * melts away as the picture lands.
 * Our own take on an AI image "generating" loader, inspired by the idea of
 * Bencho's Generate block; written from scratch, with a different look.
 */

const W = 240
const H = 420
const SRC = '/img/generate-reveal.jpg'
/* how many denoising steps the reveal is split into */
const STEPS = 12
/* two noise layers, both scaled up smooth: soft colour blobs and a fine grain */
const BLOBS = [30, 52] as const
const SPECKS = [120, 210] as const

interface GenerateRevealProps {
  /** Seconds from the press to the finished picture. */
  pace?: number
  /** Boiling colour noise over the picture while it is generated. */
  noise?: boolean
}

type Phase = 'idle' | 'running' | 'done'

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

/** A small canvas of random colour, refilled to make the noise boil. */
function makeNoise([w, h]: readonly [number, number]) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const image = ctx?.createImageData(w, h)
  const fill = () => {
    if (!ctx || !image) return
    const d = image.data
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.random() * 255
      d[i + 1] = Math.random() * 255
      d[i + 2] = Math.random() * 255
      d[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  }
  fill()
  return { canvas: c, fill }
}

export function GenerateReveal({ pace = 5, noise = true }: GenerateRevealProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement | null>(null)
  const grain = useRef<ReturnType<typeof makeNoise>[]>([])
  const frame = useRef(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    const img = new Image()
    img.src = SRC
    image.current = img
    grain.current = [makeNoise(BLOBS), makeNoise(SPECKS)]
    return () => cancelAnimationFrame(frame.current)
  }, [])

  /** Draw the picture `q` of the way generated (0 is pure noise, 1 the photo). */
  const draw = (q: number, withNoise: boolean) => {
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
    const left = 1 - q
    // the photo: very blurred and grey at first, sharp and in colour at the end
    const blur = 28 * left ** 1.5 * dpr
    ctx.filter = `blur(${blur.toFixed(1)}px) saturate(${(0.2 + 0.8 * q).toFixed(3)}) brightness(${(0.88 + 0.12 * q).toFixed(3)})`
    ctx.imageSmoothingEnabled = true
    // drawn a little larger, so the blur does not pull in the edges
    const bleed = blur * 1.5
    ctx.drawImage(img, sx, sy, sw, sh, -bleed, -bleed, c.width + bleed * 2, c.height + bleed * 2)
    ctx.filter = 'none'
    const [blobs, specks] = grain.current
    if (withNoise && blobs && specks && left > 0.001) {
      // soft blobs of colour, then a finer grain, both thinning out
      ctx.globalAlpha = 0.85 * left ** 1.3
      ctx.drawImage(blobs.canvas, 0, 0, c.width, c.height)
      ctx.globalAlpha = 0.4 * left ** 1.1
      ctx.drawImage(specks.canvas, 0, 0, c.width, c.height)
      ctx.globalAlpha = 1
    }
  }

  const run = () => {
    cancelAnimationFrame(frame.current)
    const start = performance.now()
    let boiled = start
    setPhase('running')
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (pace * 1000))
      // a dozen denoising steps, each easing in and out, on an overall ease-out
      const s = t * STEPS
      const k = Math.floor(s)
      const stepped = Math.min(1, (k + easeInOut(s - k)) / STEPS)
      const q = 1 - (1 - stepped) ** 2.2
      if (now - boiled > 90) {
        for (const layer of grain.current) layer.fill()
        boiled = now
      }
      draw(q, noise)
      root.current?.style.setProperty('--t', q.toFixed(3))
      setPercent(Math.round(t * 100))
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else setPhase('done')
    }
    const img = image.current
    if (img && !img.complete) img.onload = () => (frame.current = requestAnimationFrame(tick))
    else frame.current = requestAnimationFrame(tick)
  }

  return (
    <div ref={root} className="gen" data-phase={phase} style={{ width: W, height: H }}>
      <canvas ref={canvas} className="gen-canvas" style={{ width: W, height: H }} aria-hidden="true" />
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
