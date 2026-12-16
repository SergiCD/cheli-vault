import { type CSSProperties, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Lock, LockOpen, Shuffle } from 'lucide-react'
import { type Colour, darkText, generate, hex, type Scheme, spread } from './palette'

/*
 * Color palette: five colours, random but never at random. Each new palette
 * keeps one scheme and a measured contrast; lock the colours you like and
 * the rest rise like paint into their swatches. Tap a colour to copy it.
 */

/** The first palette, so the page always opens on a good one. */
const FIRST: readonly Colour[] = [
  { l: 0.27, c: 0.05, h: 262 },
  { l: 0.62, c: 0.13, h: 35 },
  { l: 0.8, c: 0.08, h: 62 },
  { l: 0.45, c: 0.07, h: 200 },
  { l: 0.95, c: 0.02, h: 85 },
]

interface ColorPaletteProps {
  /** Which scheme new palettes follow; `Al azar` changes it every time. */
  scheme?: 'Al azar' | Scheme
  /** The least contrast between the darkest and the lightest colour. */
  contrast?: number
  onChange?: (colours: readonly string[]) => void
}

export function ColorPalette({ scheme = 'Al azar', contrast = 4.5, onChange }: ColorPaletteProps) {
  const [colours, setColours] = useState<readonly Colour[]>(FIRST)
  const [named, setNamed] = useState<Scheme>('Complementarios')
  const [locked, setLocked] = useState<readonly boolean[]>(() => FIRST.map(() => false))
  const [copied, setCopied] = useState<number | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const before = useRef(colours)
  const timer = useRef(0)

  function shuffle() {
    const next = generate(
      colours.map((colour, i) => (locked[i] ? colour : null)),
      { scheme: scheme === 'Al azar' ? undefined : scheme, least: contrast },
    )
    setColours(next.colours)
    setNamed(next.scheme)
    onChange?.(next.colours.map(hex))
  }

  async function copy(i: number) {
    try {
      await navigator.clipboard.writeText(hex(colours[i]))
    } catch {
      // without a clipboard it still says so; the hex is on the swatch anyway
    }
    setCopied(i)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(null), 1300)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  // new paint rises into every swatch that changed, one after another
  useLayoutEffect(() => {
    const old = before.current
    before.current = colours
    if (old === colours || !root.current) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const swatches = root.current.querySelectorAll<HTMLElement>('.palette-swatch')
    let order = 0
    colours.forEach((colour, i) => {
      if (old[i] === colour) return
      const swatch = swatches[i]
      const paint = swatch.querySelector<HTMLElement>('.palette-paint')!
      swatch.style.setProperty('--was', hex(old[i]))
      if (still) return
      const delay = order++ * 55
      // the hex and its colour wait for the paint to be under them
      swatch.style.setProperty('--delay', `${delay + 220}ms`)
      const rise = paint.animate(
        [
          { transform: 'translateY(104%)', borderRadius: '50% 50% 0 0 / 34px 34px 0 0' },
          { transform: 'translateY(0)', borderRadius: '50% 50% 0 0 / 0 0 0 0' },
        ],
        { duration: 620, delay, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)', fill: 'backwards' },
      )
      rise.onfinish = () => swatch.style.removeProperty('--delay')
      swatch.animate([{ scale: '1 1' }, { scale: '1.03 0.95' }, { scale: '0.99 1.02' }, { scale: '1 1' }], {
        duration: 560,
        delay: delay + 140,
        easing: 'ease-out',
      })
    })
  }, [colours])

  const onKeyDown = (event: KeyboardEvent) => {
    // the space bar asks for another palette, as long as it is not pressing a button
    if (event.key !== ' ' || (event.target as HTMLElement).closest('button')) return
    event.preventDefault()
    shuffle()
  }

  return (
    <div ref={root} className="palette" onKeyDown={onKeyDown}>
      <ul className="palette-swatches">
        {colours.map((colour, i) => {
          const code = hex(colour)
          return (
            <li
              key={i}
              className="palette-swatch"
              data-dark={darkText(colour) || undefined}
              data-locked={locked[i] || undefined}
              style={{ '--now': code } as CSSProperties}
            >
              <i className="palette-paint" />
              <button type="button" className="palette-copy" onClick={() => copy(i)} aria-label={`Copiar ${code}`}>
                <span key={copied === i ? 'copied' : code}>
                  {copied === i ? (
                    <>
                      <Check size={13} strokeWidth={3} aria-hidden="true" /> Copiado
                    </>
                  ) : (
                    code
                  )}
                </span>
              </button>
              <button
                type="button"
                className="palette-lock"
                aria-pressed={locked[i]}
                aria-label={`Bloquear ${code}`}
                onClick={() => setLocked((was) => was.map((on, at) => (at === i ? !on : on)))}
              >
                {locked[i] ? (
                  <Lock size={14} strokeWidth={2.4} aria-hidden="true" />
                ) : (
                  <LockOpen size={14} strokeWidth={2.4} aria-hidden="true" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="palette-bar">
        <p>
          <span key={named}>{named}</span>
          <span title="Contraste entre el color más oscuro y el más claro">
            {spread(colours).toFixed(1).replace('.', ',')} : 1
          </span>
        </p>
        <button type="button" className="palette-shuffle" onClick={shuffle}>
          <Shuffle size={16} strokeWidth={2.4} aria-hidden="true" />
          Otra
        </button>
      </div>
      <p className="palette-said" aria-live="polite">
        {copied === null ? '' : `${hex(colours[copied])} copiado`}
      </p>
    </div>
  )
}
