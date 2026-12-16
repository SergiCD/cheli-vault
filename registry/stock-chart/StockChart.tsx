import { type KeyboardEvent, type PointerEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { draw, POINTS, readAt, shape, slack, tighten } from './cord'

/*
 * Stock chart: the price is a cord. Pick another range and it comes loose
 * right above the button, the change runs along it and it trembles until it
 * is tight again. Run a finger over it to read any moment.
 */

const W = 280
const H = 136
/** Room for the trembling, above and below. */
const AIR = 20

export interface StockRange {
  /** On the button, e.g. `1 S`. */
  name: string
  /** What it covers, for the caption and screen readers, e.g. `esta semana`. */
  span: string
  values: readonly number[]
  /** The moment at a place of the range, from 0 (start) to 1 (end). */
  when: (at: number) => string
}

interface StockChartProps {
  name?: string
  ranges: readonly StockRange[]
  currency?: string
  /** How long it trembles, 0 to 100. */
  tremble?: number
  /** Green when it rises and pink when it falls, vivid or pastel; in greys, only ink. */
  color?: 'Grises' | 'Vivos' | 'Pastel'
  onRange?: (index: number) => void
}

const yOf = (up: number) => H - AIR - up * (H - AIR * 2)

export function StockChart({
  name = 'Grafito',
  ranges,
  currency = 'EUR',
  tremble = 50,
  color = 'Vivos',
  onRange,
}: StockChartProps) {
  const [pick, setPick] = useState(0)
  const [rises, setRises] = useState(() => ranges[0].values[ranges[0].values.length - 1] >= ranges[0].values[0])
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const chart = useRef<HTMLDivElement>(null)
  const price = useRef<HTMLElement>(null)
  const change = useRef<HTMLSpanElement>(null)
  const when = useRef<HTMLSpanElement>(null)
  const pill = useRef<HTMLElement>(null)
  const set = useRef({ tremble })
  const m = useRef({
    raf: 0,
    last: 0,
    pick: 0,
    cord: slack(shape(ranges[0].values).up),
    goal: shape(ranges[0].values),
    base: { at: shape(ranges[0].values).base, speed: 0 },
    /** Where the cord was let go, and how far the news has run. */
    from: 0,
    reach: Infinity,
    /** The reading point, 0 to 1, and where it is asked to be. At rest it waits at the end. */
    at: { at: 1, speed: 0 },
    ask: 1,
    reading: false,
    /** The pill behind the buttons, in buttons. */
    pill: { at: 0, speed: 0 },
  })
  const money = (value: number) => value.toLocaleString('es-ES', { style: 'currency', currency })

  function paint() {
    const s = m.current
    if (!root.current || !chart.current) return
    const line = draw(s.cord.up, W, yOf)
    const at = Math.max(0, Math.min(1, s.at.at))
    const [x, y] = [at * W, yOf(readAt(s.cord.up, at))]
    const [area, dim, lit] = chart.current.querySelectorAll('path')
    area.setAttribute('d', `${line}L${W} ${H}L0 ${H}Z`)
    dim.setAttribute('d', line)
    lit.setAttribute('d', line)
    chart.current.querySelector('rect')!.setAttribute('width', x.toFixed(2))
    const base = yOf(s.base.at).toFixed(2)
    const rule = chart.current.querySelector('line')!
    rule.setAttribute('y1', base)
    rule.setAttribute('y2', base)
    chart.current.style.setProperty('--x', `${x.toFixed(2)}px`)
    chart.current.style.setProperty('--y', `${y.toFixed(2)}px`)
    chart.current.toggleAttribute('data-reading', s.reading)

    const { values, when: momentAt, span } = ranges[s.pick]
    const value = readAt(values, at)
    const gain = value / values[0] - 1
    if (price.current) price.current.textContent = money(value)
    if (change.current)
      change.current.textContent = `${Math.abs(gain * 100)
        .toFixed(1)
        .replace('.', ',')} %`
    if (when.current) when.current.textContent = s.reading ? momentAt(at) : span
    setRises(gain >= 0)
    chart.current.setAttribute('aria-valuenow', String(Math.round(at * 100)))
    chart.current.setAttribute('aria-valuetext', `${money(value)}, ${s.reading ? momentAt(at) : span}`)
    if (pill.current) {
      const lean = Math.min(0.5, Math.abs(s.pill.speed) * 0.035)
      pill.current.style.transform = `translateX(${(s.pill.at * 100).toFixed(2)}%) scale(${(1 + lean).toFixed(3)}, ${(1 - lean * 0.35).toFixed(3)})`
    }
  }

  function advance(dt: number) {
    const s = m.current
    const ease = (it: { at: number; speed: number }, goal: number, stiff: number, drag: number) => {
      it.speed += ((goal - it.at) * stiff - it.speed * drag) * dt
      it.at += it.speed * dt
      if (Math.abs(goal - it.at) > 0.0006 || Math.abs(it.speed) > 0.006) return true
      it.at = goal
      it.speed = 0
      return false
    }
    s.reach += 240 * dt
    const loose = tighten(s.cord, s.goal.up, dt, {
      drag: 22 - set.current.tremble * 0.2,
      from: s.from,
      reach: s.reach,
    })
    const others = [
      ease(s.base, s.goal.base, 150, 22),
      // under a finger it keeps up; let go, it runs back along the cord
      ease(s.at, s.ask, s.reading ? 900 : 70, s.reading ? 60 : 15),
      ease(s.pill, s.pick, 260, 22),
    ]
    return loose || others.some(Boolean)
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.cord = slack(s.goal.up)
      s.base = { at: s.goal.base, speed: 0 }
      s.at = { at: s.ask, speed: 0 }
      s.pill = { at: s.pick, speed: 0 }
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

  function choose(index: number) {
    const s = m.current
    if (index === s.pick) return
    s.pick = index
    s.goal = shape(ranges[index].values)
    s.from = Math.round(((index + 0.5) / ranges.length) * (POINTS - 1))
    s.reach = 0
    // plucked down, towards the button
    s.cord.speed.forEach((_, i) => {
      s.cord.speed[i] -= set.current.tremble * 0.16 * Math.exp(-(((i - s.from) / 6) ** 2))
    })
    setPick(index)
    onRange?.(index)
    run()
  }

  function read(at: number | null) {
    const s = m.current
    s.reading = at !== null
    s.ask = at === null ? 1 : Math.max(0, Math.min(1, at))
    run()
  }

  useLayoutEffect(() => {
    set.current = { tremble }
  }, [tremble])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only draws the first frame
  }, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    read((event.clientX - box.left) / box.width)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const { ask } = m.current
    const step = 1 / (POINTS - 1)
    const to = { ArrowRight: ask + step, ArrowLeft: ask - step, Home: 0, End: 1 }[event.key]
    if (event.key === 'Escape') read(null)
    if (to === undefined) return
    event.preventDefault()
    read(to)
  }

  return (
    <div
      ref={root}
      className="stock"
      data-down={!rises || undefined}
      data-color={{ Grises: undefined, Vivos: 'vivid', Pastel: 'pastel' }[color]}
    >
      <div className="stock-head">
        <span>{name}</span>
        <strong ref={price} />
        <p>
          <span className="stock-change">
            <TrendingUp size={14} strokeWidth={2.6} aria-hidden="true" />
            <span className="stock-sign">{rises ? 'Sube' : 'Baja'}</span>
            <span ref={change} />
          </span>
          <span ref={when} />
        </p>
      </div>
      <div
        ref={chart}
        className="stock-chart"
        role="slider"
        tabIndex={0}
        aria-label={`Precio de ${name}, ${ranges[pick].span}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={100}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={() => read(null)}
        onPointerUp={(event) => event.pointerType !== 'mouse' && read(null)}
        onPointerCancel={() => read(null)}
        onKeyDown={onKeyDown}
        onBlur={() => read(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.2" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}read`}>
              <rect x={0} y={-H} height={H * 3} width={W} />
            </clipPath>
          </defs>
          <line x1={0} x2={W} />
          <path fill={`url(#${id}fill)`} clipPath={`url(#${id}read)`} />
          <path className="stock-cord" opacity={0.28} />
          <path className="stock-cord" clipPath={`url(#${id}read)`} />
        </svg>
        <i />
      </div>
      <div className="stock-ranges" role="group" aria-label="Periodo">
        <i ref={pill} style={{ width: `calc(${100 / ranges.length}% - ${8 / ranges.length}px)` }} />
        {ranges.map((range, i) => (
          <button
            key={range.name}
            type="button"
            aria-pressed={i === pick}
            aria-label={range.span}
            onClick={() => choose(i)}
          >
            {range.name}
          </button>
        ))}
      </div>
    </div>
  )
}
