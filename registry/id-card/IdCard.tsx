import { RefreshCw } from 'lucide-react'
import { type CSSProperties, useRef, useState } from 'react'

/*
 * ID card: a holographic identity card that leans toward the pointer while a
 * sheen slides across it, and flips over to show its pass on the back. Our
 * own design (portrait, pattern, colours and text), inspired by the identity
 * card on ikeacrisp.com.
 */

const PALETTES = {
  Melocotón: { a: '#ffd9c7', b: '#f3c6ff', c: '#c9e7ff', ink: '#5a2a3c', line: '#ff8a6b' },
  Menta: { a: '#cff7e6', b: '#d7f0ff', c: '#efffc4', ink: '#123f3a', line: '#22b39a' },
  Lavanda: { a: '#e4dcff', b: '#ffd6ec', c: '#d2f1ff', ink: '#2c2560', line: '#7c6cff' },
} as const

type Palette = keyof typeof PALETTES

interface IdCardProps {
  /** The name on the card. */
  name?: string
  /** The trade under the name. */
  role?: string
  /** The card's colours. */
  palette?: Palette
  /** How far the card leans toward the pointer, in degrees. */
  tilt?: number
}

export function IdCard({ name = 'CHELI VAULT', role = 'DISEÑADORA', palette = 'Melocotón', tilt = 10 }: IdCardProps) {
  const card = useRef<HTMLDivElement>(null)
  const [flipped, setFlipped] = useState(false)
  const colours = PALETTES[palette] ?? PALETTES.Melocotón

  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = card.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const px = (e.clientX - box.left) / box.width
    const py = (e.clientY - box.top) / box.height
    el.style.setProperty('--px', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--py', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--ry', `${((px - 0.5) * tilt * 2).toFixed(2)}deg`)
    el.style.setProperty('--rx', `${((0.5 - py) * tilt * 1.4).toFixed(2)}deg`)
    el.dataset.live = ''
  }

  const rest = () => {
    const el = card.current
    if (!el) return
    for (const p of ['--px', '--py', '--rx', '--ry']) el.style.removeProperty(p)
    delete el.dataset.live
  }

  const style = {
    '--a': colours.a,
    '--b': colours.b,
    '--c': colours.c,
    '--ink': colours.ink,
    '--line': colours.line,
  } as CSSProperties

  return (
    <div className="idc">
      <div
        ref={card}
        className="idc-card"
        style={style}
        data-flipped={flipped || undefined}
        onPointerMove={follow}
        onPointerLeave={rest}
      >
        <div className="idc-flip">
          <section className="idc-face idc-front" aria-hidden={flipped}>
            <span className="idc-pattern" />
            <div className="idc-portrait">
              <Portrait />
            </div>
            <div className="idc-fields">
              <p className="idc-head">
                TARJETA DE IDENTIDAD <span>CV-0712</span>
              </p>
              <Field label="NOMBRE" value={name} />
              <Field label="EDAD" value="27" />
              <Field label="OFICIO" value={role} />
              <Field label="NIVEL" value="ACCESO VII" />
            </div>
            <span className="idc-mark">CV</span>
            <span className="idc-sheen" />
          </section>
          <section className="idc-face idc-back" aria-hidden={!flipped}>
            <span className="idc-pattern" />
            <span className="idc-stripe" />
            <p className="idc-pass">PASE</p>
            <Barcode />
            <p className="idc-foot">
              <span>CHELI VAULT</span>
              <span>CV-0712</span>
            </p>
            <span className="idc-sheen" />
          </section>
        </div>
      </div>
      <button type="button" className="idc-turn" onClick={() => setFlipped((f) => !f)}>
        <RefreshCw size={15} aria-hidden="true" />
        {flipped ? 'Ver el frente' : 'Girar'}
      </button>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <p className="idc-field">
      <span>{label}</span>
      {value}
    </p>
  )
}

/** A line drawing of a person with curly hair and round glasses. */
function Portrait() {
  return (
    <svg
      viewBox="0 0 120 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* curls */}
      <path d="M30 62c-8-4-10-16-2-22-4-10 6-20 15-15 3-11 18-13 23-4 8-7 22-2 21 9 10 0 15 12 8 19 6 7 1 18-7 17" />
      <path d="M36 46c4 3 9 3 12-1M58 34c2 5 8 7 13 4M80 44c3 4 8 5 11 2" />
      {/* face */}
      <path d="M36 62c0 26 10 44 25 44s25-18 25-44" />
      {/* glasses */}
      <circle cx="49" cy="70" r="8" />
      <circle cx="73" cy="70" r="8" />
      <path d="M57 70h8M41 68l-6-2M81 68l6-2" />
      {/* eyes, nose, mouth, freckles */}
      <path d="M48 71h2M72 71h2" strokeWidth="3.4" />
      <path d="M61 76c-2 6-2 9 2 10" />
      <path d="M53 94c5 4 12 4 17-1" />
      <path d="M44 84h.1M48 86h.1M75 85h.1M79 83h.1" strokeWidth="3" />
      {/* neck and collar */}
      <path d="M52 105v10M70 105v10M38 132c4-10 14-15 23-15s19 5 23 15" />
    </svg>
  )
}

/** A barcode drawn from fixed widths, so it is the same on every render. */
function Barcode() {
  const bars = [3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 1, 2, 1, 3, 2, 2, 1, 1, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1]
  let x = 0
  return (
    <svg className="idc-barcode" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true">
      {bars.map((w, i) => {
        const bar = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="34" /> : null
        x += w + 1
        return bar
      })}
    </svg>
  )
}
