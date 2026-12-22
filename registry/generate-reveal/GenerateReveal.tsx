import { useEffect, useRef, useState } from 'react'
import { enlarge, randomFrom, soak } from './ink'

/*
 * Generate reveal: the picture soaks into a sheet of paper. The button draws
 * itself into a drop of ink and falls where you pressed, and the stain spreads
 * from there: wet paper first, then a dark rim of pigment, then the wash, and
 * behind it the photo coming up. The bright parts of the photo resist the ink
 * like wax, so the picture can be guessed as soon as the ink goes by. No two
 * stains are the same. ink.ts works out when the ink reaches each point.
 */

const W = 240
const H = 420
const SRC = '/img/generate-reveal.jpg'
/* the stain is drawn at the photo's own size, and worked out on a small grid */
const PX = 384
const PY = 672
const GRID = 2
/* in the same unit as the arrival times: how far the wet paper runs ahead, and
   how long after the ink the photo is fully up */
const WET = 0.045
const UP = 0.42
/* steps of the look-up table, from the wet edge to the finished photo */
const TONES = 512
const DROP_MS = 620

interface GenerateRevealProps {
  /** Seconds from the press to the finished picture. */
  pace?: number
  /** How ragged the stain is, from an even circle (0) to long threads (100). */
  spread?: number
  /** The colour of the ink. */
  color?: string
}

type Phase = 'idle' | 'dropping' | 'running' | 'done'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** The photo, cropped to the frame, as plain pixels. */
function pixelsOf(img: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = PX
  c.height = PY
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  // a hair larger than the frame: the scan has a white nick on its edge
  const scale = Math.max(PX / img.naturalWidth, PY / img.naturalHeight) * 1.03
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (PX - w) / 2, (PY - h) / 2, w, h)
  return ctx.getImageData(0, 0, PX, PY).data
}

/** Any CSS colour as red, green and blue. */
function rgbOf(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 1
  const ctx = c.getContext('2d')
  if (!ctx) return [38, 70, 200]
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}

/** What the paper looks like at each moment, from just wet to the photo. */
function makeTones([r, g, b]: number[]) {
  const ink = new Float32Array(TONES + 1)
  const photo = new Float32Array(TONES + 1)
  const shade = new Float32Array((TONES + 1) * 3)
  for (let i = 0; i <= TONES; i++) {
    const age = (i / TONES) * (UP + WET) - WET
    // the pigment piles up at the edge of the wet patch and dries darker there
    const rim = smooth(-0.004, 0.004, age) * (1 - smooth(0.006, 0.05, age))
    ink[i] = 0.13 * smooth(-WET, -0.008, age) + 0.69 * smooth(-0.006, 0.006, age) + 0.18 * rim
    photo[i] = smooth(0.03, UP, age)
    const dark = 1 - 0.42 * rim
    shade.set([r * dark, g * dark, b * dark], i * 3)
  }
  return { ink, photo, shade }
}

/** One stain, ready to be drawn further and further along. */
function makeStain(photo: Uint8ClampedArray, x: number, y: number, rough: number, color: string) {
  const seed = Math.floor(Math.random() * 1e9)
  const w = W / GRID
  const h = H / GRID
  const when = enlarge(soak(w, h, x / GRID, y / GRID, rough, seed), w, h, PX, PY)
  const takes = new Float32Array(PX * PY)
  const random = randomFrom(seed + 1)
  for (let i = 0; i < takes.length; i++) {
    // the grain of the paper frays the edge, pixel by pixel
    const grain = random() - 0.5
    when[i] += grain * 0.012 * rough
    const light = (photo[i * 4] * 0.3 + photo[i * 4 + 1] * 0.59 + photo[i * 4 + 2] * 0.11) / 255
    // how much ink this point takes: little where the photo is bright
    takes[i] = (1 - 0.72 * light) * (1 + grain * 0.14)
  }
  const tones = makeTones(rgbOf(color))
  const image = new ImageData(PX, PY)
  let done = -Infinity

  /** Draw the stain with the ink at `front`; only what changed is touched. */
  const draw = (ctx: CanvasRenderingContext2D, front: number) => {
    const out = image.data
    const { ink, photo: up, shade } = tones
    const step = TONES / (UP + WET)
    for (let i = 0, p = 0; i < when.length; i++, p += 4) {
      const age = front - when[i]
      if (age <= -WET || when[i] < done) continue
      const t = age >= UP ? TONES : ((age + WET) * step) | 0
      const wash = Math.min(1, ink[t] * takes[i])
      const show = up[t]
      const under = wash * (1 - show)
      const alpha = under + show
      if (alpha <= 0) continue
      out[p] = (shade[t * 3] * under + photo[p] * show) / alpha
      out[p + 1] = (shade[t * 3 + 1] * under + photo[p + 1] * show) / alpha
      out[p + 2] = (shade[t * 3 + 2] * under + photo[p + 2] * show) / alpha
      out[p + 3] = alpha * 255
    }
    done = front - UP
    ctx.putImageData(image, 0, 0)
  }
  /** When the ink gets to a point of the frame. */
  const reaches = (x: number, y: number) =>
    when[Math.floor(clamp(y / H, 0, 0.999) * PY) * PX + Math.floor(clamp(x / W, 0, 0.999) * PX)]
  return { draw, reaches }
}

export function GenerateReveal({ pace = 5, spread = 60, color = '#2746c9' }: GenerateRevealProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const photo = useRef<Uint8ClampedArray | null>(null)
  const drop = useRef<Animation | null>(null)
  const frame = useRef(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    const img = new Image()
    // its pixels are read below, which a photo from another site only allows this way
    img.crossOrigin = 'anonymous'
    img.onload = () => (photo.current = pixelsOf(img))
    img.src = SRC
    return () => {
      img.onload = null
      cancelAnimationFrame(frame.current)
      drop.current?.cancel()
    }
  }, [])

  // the button is out of sight once the ink runs: give it its shape back
  useEffect(() => {
    if (phase === 'running') drop.current?.cancel()
  }, [phase])

  /** Let the ink run from where it fell. */
  const run = (stain: ReturnType<typeof makeStain>) => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, PX, PY)
    root.current?.style.setProperty('--t', '0')
    setPercent(0)
    setPhase('running')
    const start = performance.now()
    const length = Math.max(0.5, pace) * 1000 - DROP_MS
    const tick = (now: number) => {
      const t = clamp((now - start) / length)
      // paper drinks fast at first and slower the further the ink has to go
      const front = 0.012 + (1.02 + UP - 0.012) * (0.78 * t + 0.22 * (1 - (1 - t) ** 3))
      stain.draw(ctx, front)
      root.current?.style.setProperty('--t', t.toFixed(3))
      // each figure turns white as the ink gets under it
      const line = count.current
      for (const sign of (line?.children ?? []) as HTMLElement[]) {
        const x = W / 2 - line!.offsetWidth / 2 + sign.offsetLeft + sign.offsetWidth / 2
        sign.toggleAttribute('data-inked', front > stain.reaches(x, H / 2))
      }
      setPercent(Math.round(t * 100))
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else setPhase('done')
    }
    frame.current = requestAnimationFrame(tick)
  }

  /** The button draws in to a drop, which falls at (`x`, `y`) on the paper. */
  const press = (x: number, y: number) => {
    const el = button.current
    if (!el || !photo.current || phase === 'dropping' || phase === 'running') return
    const stain = makeStain(photo.current, x, y, spread / 60, color)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ctx = canvas.current?.getContext('2d')
      if (ctx) stain.draw(ctx, 2 + UP)
      setPhase('done')
      return
    }
    setPhase('dropping')
    const { offsetWidth: w, offsetHeight: h } = el
    const there = `calc(-50% + ${(x - W / 2).toFixed(1)}px) calc(-50% + ${(y - H / 2).toFixed(1)}px)`
    const round = { width: '20px', height: '20px', padding: '0', color: 'transparent', backgroundColor: color }
    drop.current = el.animate(
      [
        { width: `${w}px`, height: `${h}px`, scale: 1, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
        // it gathers itself, lifted off the paper
        { ...round, translate: there, scale: 1.5, boxShadow: '0 16px 18px rgb(0 0 0 / 0.22)', offset: 0.58 },
        { ...round, translate: there, scale: 1.55, offset: 0.7, easing: 'cubic-bezier(0.7, 0, 1, 0.6)' },
        // and lands
        { ...round, translate: there, scale: 0.4, boxShadow: '0 0 0 rgb(0 0 0 / 0)' },
      ],
      { duration: DROP_MS, fill: 'forwards' },
    )
    drop.current.onfinish = () => run(stain)
  }

  /** Where on the paper a press landed, whatever size the frame is drawn at. */
  const pressAt = (event: React.MouseEvent) => {
    const box = root.current?.getBoundingClientRect()
    // a press from the keyboard has no place: the drop falls in the middle
    if (!box || event.detail === 0) press(W / 2, H / 2)
    else press(clamp((event.clientX - box.left) / box.width) * W, clamp((event.clientY - box.top) / box.height) * H)
  }

  const busy = phase === 'dropping' || phase === 'running'
  return (
    <div
      ref={root}
      className="gen"
      data-phase={phase}
      style={{ width: W, height: H }}
      onClick={(event) => {
        // blank paper can be pressed anywhere; a finished photo, only its button
        if (phase === 'idle' || button.current?.contains(event.target as Node)) pressAt(event)
      }}
    >
      <canvas ref={canvas} className="gen-canvas" width={PX} height={PY} aria-hidden="true" />
      {phase === 'running' && (
        <span
          ref={count}
          className="gen-count"
          role="progressbar"
          aria-label="Revelando"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          {[...String(percent)].map((digit, i) => (
            <span key={i}>{digit}</span>
          ))}
          <small>%</small>
        </span>
      )}
      <button ref={button} type="button" className="gen-button" aria-disabled={busy || undefined}>
        {phase === 'done' || (busy && percent > 0) ? 'Otra vez' : 'Revelar'}
      </button>
    </div>
  )
}
