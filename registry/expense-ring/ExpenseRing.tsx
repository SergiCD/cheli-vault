import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { arc, polar, pull, type Slice, sliceAt, slices, type Spring, stretch } from './ring'

/*
 * Expense ring: pull a piece out of the ring and its amount flies into the
 * middle. A tap does the same; pull it back, or tap the middle, to let go.
 */

const SIZE = 260
/** The middle of the ring's band, and how thick it is. */
const RADIUS = 92
const BAND = 30
/** How far a chosen piece stays out. */
const OUT = 13
const GAP = 0.06

export interface Expense {
  name: string
  amount: number
}

interface ExpenseRingProps {
  title?: string
  /** What the ring covers, under the total, e.g. `en diciembre`. */
  span?: string
  expenses: readonly Expense[]
  currency?: string
  /** How springy the pieces are, 0 to 100. */
  bounce?: number
  /** One hue per expense instead of greys. There are five hues: from the sixth on, they stay grey. */
  color?: 'Grises' | 'Vivos' | 'Pastel'
  onPick?: (index: number | null) => void
}

export function ExpenseRing({
  title = 'Gastos',
  span = 'en diciembre',
  expenses,
  currency = 'EUR',
  bounce = 50,
  color = 'Grises',
  onPick,
}: ExpenseRingProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const [shown, setShown] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    picked: null as number | null,
    hover: null as number | null,
    drag: null as null | { i: number; x: number; y: number; by: number; moved: boolean },
    out: expenses.map((): Spring => ({ at: 0, speed: 0 })),
    /** The amount on its way to the middle: 0 on its piece, 1 in the middle. */
    fly: { at: 0, speed: 0 },
    shown: 0,
  })
  const pieces: Slice[] = slices(
    expenses.map((expense) => expense.amount),
    GAP,
  )
  // the biggest piece is the darkest grey
  const rank = expenses.map((expense) => expenses.filter((other) => other.amount > expense.amount).length)
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const money = (value: number) =>
    value.toLocaleString('es-ES', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      useGrouping: 'always',
    } as Intl.NumberFormatOptions)

  function goal(i: number) {
    const s = m.current
    if (s.drag?.i === i) return stretch(s.drag.by + (s.picked === i ? OUT : 0), OUT)
    return s.picked === i ? OUT : s.hover === i ? 4 : 0
  }

  function paint() {
    const s = m.current
    if (!stage.current) return
    const groups = stage.current.querySelectorAll<SVGGElement>('.ring-piece')
    pieces.forEach((piece, i) => {
      const [x, y] = polar(piece.mid, s.out[i].at)
      groups[i].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      groups[i].style.strokeWidth = `${BAND + Math.max(0, Math.min(1, s.out[i].at / OUT)) * 5}`
    })
    const t = s.fly.at
    const piece = pieces[s.shown]
    const [x, y] = polar(piece.mid, RADIUS + s.out[s.shown].at)
    const fly = stage.current.querySelector<HTMLElement>('.ring-fly')!
    fly.style.transform = `translate(${(x * (1 - t)).toFixed(2)}px, ${(y * (1 - t)).toFixed(2)}px) scale(${(0.42 + 0.58 * t).toFixed(3)})`
    fly.style.opacity = Math.max(0, Math.min(1, t * 1.6)).toFixed(3)
    fly.style.filter = `blur(${(Math.max(0, 1 - t) * 4).toFixed(2)}px)`
  }

  function advance(dt: number) {
    const s = m.current
    const springy = set.current.bounce / 100
    let moving = false
    s.out.forEach((spring, i) => {
      const held = s.drag?.i === i
      if (pull(spring, goal(i), dt, held ? 900 : 320, held ? 60 : 26 - springy * 16)) moving = true
    })
    if (pull(s.fly, s.picked === null ? 0 : 1, dt, 170, 22 - springy * 8)) moving = true
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.out.forEach((spring, i) => {
        spring.at = goal(i)
        spring.speed = 0
      })
      s.fly = { at: s.picked === null ? 0 : 1, speed: 0 }
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      let moving = true
      for (let left = time; left > 0; left -= 1 / 240) moving = advance(1 / 240)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function pick(index: number | null) {
    const s = m.current
    if (index === s.picked) return run()
    // a new piece sends its own amount from the start
    if (index !== null) {
      if (s.picked !== null) s.fly = { at: 0, speed: 0 }
      s.shown = index
      setShown(index)
    }
    s.picked = index
    setPicked(index)
    onPick?.(index)
    run()
  }

  const at = (event: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect()
    const scale = SIZE / box.width
    return [(event.clientX - box.left) * scale - SIZE / 2, (event.clientY - box.top) * scale - SIZE / 2] as const
  }
  const under = (x: number, y: number) => sliceAt(pieces, x, y, RADIUS - BAND / 2 - 8, RADIUS + BAND / 2 + OUT + 10)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const [x, y] = at(event)
    const i = under(x, y)
    if (i === null) {
      // the middle lets go
      if (Math.hypot(x, y) < RADIUS - BAND / 2) pick(null)
      return
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    m.current.drag = { i, x, y, by: 0, moved: false }
    run()
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    const [x, y] = at(event)
    if (!s.drag) {
      const hover = event.pointerType === 'mouse' ? under(x, y) : null
      if (hover !== s.hover) {
        s.hover = hover
        run()
      }
      return
    }
    const [dx, dy] = [x - s.drag.x, y - s.drag.y]
    const [ox, oy] = polar(pieces[s.drag.i].mid, 1)
    s.drag.by = dx * ox + dy * oy
    s.drag.moved ||= Math.hypot(dx, dy) > 4
    run()
  }

  const onPointerUp = () => {
    const s = m.current
    const drag = s.drag
    if (!drag) return
    s.drag = null
    const was = s.picked === drag.i
    if (!drag.moved) pick(was ? null : drag.i)
    else if ((was ? OUT : 0) + drag.by > OUT * 0.55) pick(drag.i)
    else pick(was ? null : s.picked)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const s = m.current
    const last = expenses.length - 1
    const to = {
      ArrowRight: s.picked === null ? 0 : (s.picked + 1) % expenses.length,
      ArrowDown: s.picked === null ? 0 : (s.picked + 1) % expenses.length,
      ArrowLeft: s.picked === null ? last : (s.picked + last) % expenses.length,
      ArrowUp: s.picked === null ? last : (s.picked + last) % expenses.length,
      Home: 0,
      End: last,
    }[event.key]
    if (event.key === 'Escape') pick(null)
    if (to === undefined) return
    event.preventDefault()
    pick(to)
  }

  useLayoutEffect(() => {
    set.current = { bounce }
  }, [bounce])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only draws the first frame
  }, [])

  const chosen = expenses[shown]
  const share = (expense: Expense) => `${Math.round((expense.amount / (total || 1)) * 100)} %`

  return (
    <div
      className="ring"
      data-picked={picked !== null || undefined}
      data-color={{ Grises: undefined, Vivos: 'vivid', Pastel: 'pastel' }[color]}
    >
      <div
        ref={stage}
        className="ring-stage"
        role="slider"
        tabIndex={0}
        aria-label={`${title} ${span}, por categoría`}
        aria-valuemin={1}
        aria-valuemax={expenses.length}
        aria-valuenow={picked === null ? undefined : picked + 1}
        aria-valuetext={
          picked === null ? `Total, ${money(total)}` : `${chosen.name}, ${money(chosen.amount)}, ${share(chosen)}`
        }
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          m.current.hover = null
          run()
        }}
        onKeyDown={onKeyDown}
        onBlur={() => pick(null)}
      >
        <svg viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden="true">
          {pieces.map((piece, i) => {
            // the round ends eat into the piece, so it is drawn that much shorter
            const cap = BAND / 2 / RADIUS
            const [from, to] =
              piece.end - piece.start > cap * 2 ? [piece.start + cap, piece.end - cap] : [piece.mid, piece.mid + 0.001]
            return (
              <g
                key={expenses[i].name}
                className="ring-piece"
                data-rank={Math.min(4, rank[i])}
                data-series={i < 5 ? i : undefined}
                data-on={i === picked || undefined}
              >
                <path d={arc(from, to, RADIUS)} />
              </g>
            )
          })}
        </svg>
        <div className="ring-rest" aria-hidden="true">
          <span>{title}</span>
          <strong>{money(total)}</strong>
          <span>{span}</span>
        </div>
        <div className="ring-pick" aria-hidden="true">
          <span key={`name${shown}`}>{chosen.name}</span>
          <span key={`share${shown}`}>{share(chosen)} del total</span>
        </div>
        <strong className="ring-fly" aria-hidden="true">
          {money(chosen.amount)}
        </strong>
      </div>
    </div>
  )
}
