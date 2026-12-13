import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CreditCard, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { PILL, stack } from './stack'

/*
 * Pill accordion: a pile of soft pills. The one you press swells into a card
 * and shoves the others, which squash, spread to the sides and spring back one
 * after another, like a wave going through the pile. They really rest on each
 * other: nothing overlaps while it bounces.
 */

export interface AccordionItem {
  title: string
  icon?: ReactNode
  body: ReactNode
  /** Short facts under the text, each in its own little pill. */
  facts?: readonly string[]
}

interface PillAccordionProps {
  items?: readonly AccordionItem[]
  /** Which one starts open, counting from 1; 0 for none. */
  open?: number
  /** Only one open at a time. */
  single?: boolean
  /** How springy the pile is, 0 to 100. */
  bounce?: number
}

const QUESTIONS: readonly AccordionItem[] = [
  {
    title: 'Envíos',
    icon: <Truck />,
    body: 'Sale el mismo día si pides antes de las 14:00. Te avisamos al salir y al llegar.',
    facts: ['24–48 h', 'Gratis desde 50 €'],
  },
  {
    title: 'Devoluciones',
    icon: <RotateCcw />,
    body: 'Pruébalo en casa con calma. Si no te convence, pasamos a recogerlo.',
    facts: ['30 días', 'Recogida gratis'],
  },
  {
    title: 'Formas de pago',
    icon: <CreditCard />,
    body: 'Paga como te venga mejor. No guardamos los datos de tu tarjeta.',
    facts: ['Tarjeta', 'Bizum', 'Apple Pay'],
  },
  {
    title: 'Garantía',
    icon: <ShieldCheck />,
    body: 'Si algo falla, lo arreglamos. Y si no tiene arreglo, te mandamos uno nuevo.',
    facts: ['3 años', 'Piezas incluidas'],
  },
]

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })

/** Pull a spring towards `goal`; true while it still moves. */
function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.0008) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < rest && Math.abs(s.speed) < rest * 12) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

export function PillAccordion({ items = QUESTIONS, open = 1, single = true, bounce = 55 }: PillAccordionProps) {
  const id = useId()
  const [opened, setOpened] = useState<readonly number[]>(open > 0 ? [open - 1] : [])
  const [told, setTold] = useState(open)
  // a new `open` from outside moves the pile, as a press would
  if (told !== open) {
    setTold(open)
    setOpened(open > 0 ? [open - 1] : [])
  }
  const root = useRef<HTMLDivElement>(null)
  const live = useRef({ opened, bounce })
  const m = useRef({
    raf: 0,
    calm: spring(opened.length ? 1 : 0),
    pills: items.map((_, i) => ({
      open: spring(opened.includes(i) ? 1 : 0),
      squash: spring(),
      panel: 0,
      pressed: false,
    })),
    /** Shoves on their way: which pill, how hard, and in how long. */
    shoves: [] as { pill: number; force: number; wait: number }[],
  })

  function paint() {
    const s = m.current
    const box = root.current
    if (!box) return
    const { placed, height } = stack(
      s.pills.map((p) => ({ open: p.open.at, squash: p.squash.at, panel: p.panel })),
      s.calm.at,
    )
    box.style.height = `${height.toFixed(2)}px`
    box.querySelectorAll<HTMLElement>('.pile-pill').forEach((el, i) => {
      const { y, width, height } = placed[i]
      el.style.width = `${width.toFixed(2)}px`
      el.style.height = `${height.toFixed(2)}px`
      el.style.transform = `translate(-50%, ${y.toFixed(2)}px)`
      el.style.setProperty('--head', `${Math.min(height, PILL).toFixed(2)}px`)
    })
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let before = 0
    const tick = (now: number) => {
      const passed = Math.min(0.04, Math.max(0.001, (now - (before || now - 16)) / 1000))
      before = now
      const turns = Math.ceil(passed / 0.008)
      let moving = false
      for (let i = 0; i < turns; i++) moving = advance(passed / turns, still)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function advance(dt: number, still: boolean) {
    const s = m.current
    const { opened, bounce } = live.current
    const run = (p: Spring, to: number, stiff: number, drag: number) => {
      if (!still) return pull(p, to, stiff, drag, dt)
      p.at = to
      p.speed = 0
      return false
    }
    // more bounce, less drag
    const loose = 1 - Math.min(100, Math.max(0, bounce)) / 100
    let moving = run(s.calm, opened.length ? 1 : 0, 170, 22)
    s.shoves = s.shoves.filter((shove) => {
      shove.wait -= dt
      if (shove.wait > 0) return true
      if (!still) s.pills[shove.pill].squash.speed += shove.force
      return false
    })
    s.pills.forEach((pill, i) => {
      const isOpen = opened.includes(i)
      // it swells with a bounce, and closes a little more soberly
      moving = run(pill.open, isOpen ? 1 : 0, 190, (isOpen ? 11 : 15) + loose * 16) || moving
      moving = run(pill.squash, pill.pressed ? (isOpen ? 0.025 : 0.09) : 0, 330, 9 + loose * 22) || moving
    })
    return moving || s.shoves.length > 0
  }

  // the panels tell how tall they are, and again if their text changes
  useLayoutEffect(() => {
    const panels = [...(root.current?.querySelectorAll<HTMLElement>('.pile-panel') ?? [])]
    const measure = () => {
      panels.forEach((panel, i) => {
        m.current.pills[i].panel = panel.offsetHeight
      })
      paint()
    }
    measure()
    const watch = new ResizeObserver(measure)
    panels.forEach((panel) => watch.observe(panel))
    return () => watch.disconnect()
  }, [items])

  // whatever opens shoves the rest, the closest first and hardest
  const was = useRef(opened)
  useLayoutEffect(() => {
    const s = m.current
    live.current = { opened, bounce }
    const changed = items.findIndex((_, i) => opened.includes(i) && !was.current.includes(i))
    const closed = items.findIndex((_, i) => !opened.includes(i) && was.current.includes(i))
    const from = changed >= 0 ? changed : closed
    if (from >= 0)
      items.forEach((_, i) => {
        const far = Math.abs(i - from)
        if (!far) return
        // opening squeezes them; closing pulls them after it, stretched
        s.shoves.push({ pill: i, force: (changed >= 0 ? 4.4 : -2.2) / far ** 0.6, wait: (far - 1) * 0.055 + 0.03 })
      })
    was.current = opened
    wake()
    // wake reads everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, bounce, items])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  const toggle = (i: number) =>
    setOpened((now) => (now.includes(i) ? now.filter((k) => k !== i) : single ? [i] : [...now, i]))

  const press = (i: number, down: boolean) => {
    if (m.current.pills[i].pressed === down) return
    m.current.pills[i].pressed = down
    wake()
  }

  return (
    <div ref={root} className="pile">
      {items.map((item, i) => {
        const isOpen = opened.includes(i)
        return (
          <section key={item.title} className="pile-pill" data-open={isOpen || undefined}>
            <h3>
              <button
                type="button"
                id={`${id}-${i}`}
                className="pile-head"
                aria-expanded={isOpen}
                aria-controls={`${id}-${i}-panel`}
                onClick={() => toggle(i)}
                onPointerDown={() => press(i, true)}
                onPointerUp={() => press(i, false)}
                onPointerLeave={() => press(i, false)}
                onPointerCancel={() => press(i, false)}
                onKeyDown={(event) => {
                  const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[event.key]
                  if (to === undefined) return
                  event.preventDefault()
                  const heads = root.current!.querySelectorAll<HTMLElement>('.pile-head')
                  heads[(to + items.length) % items.length].focus()
                }}
              >
                {item.icon && (
                  <span className="pile-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span className="pile-title">{item.title}</span>
                <span className="pile-sign" aria-hidden="true" />
              </button>
            </h3>
            <div
              className="pile-panel"
              id={`${id}-${i}-panel`}
              role="region"
              aria-labelledby={`${id}-${i}`}
              inert={!isOpen}
            >
              <div className="pile-body">{item.body}</div>
              {item.facts && (
                <ul>
                  {item.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
