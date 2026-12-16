import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { barAt, heights, lay, pull, type Spring, weights } from './bars'

/*
 * Bar chart: the bar you touch swells and pushes its neighbours aside,
 * stretches up and settles, and its value floats above it. The header reads
 * it against the bar before.
 */

const W = 280
const H = 150
const GAP = 4
/** Room above the tallest bar for the value. */
const TOP = 34

export interface Bar {
  /** Its full name, for the header and screen readers, e.g. `marzo`. */
  name: string
  /** Under the bar, e.g. `M`. */
  short: string
  value: number
}

interface BarChartProps {
  title?: string
  /** What all the bars cover, under the total, e.g. `en 2026`. */
  span?: string
  bars: readonly Bar[]
  currency?: string
  /** How much the touched bar swells, 0 to 100. */
  swell?: number
  /** The bars in one hue instead of greys. */
  color?: 'Grises' | 'Vivos' | 'Pastel'
  onTouch?: (index: number | null) => void
}

const springs = (list: readonly number[]): Spring[] => list.map((at) => ({ at, speed: 0 }))

export function BarChart({
  title = 'Ventas',
  span = 'en 2026',
  bars,
  currency = 'EUR',
  swell = 60,
  color = 'Grises',
  onTouch,
}: BarChartProps) {
  const [touched, setTouched] = useState<number | null>(null)
  const [seen, setSeen] = useState(0)
  const chart = useRef<HTMLDivElement>(null)
  const set = useRef({ swell })
  const m = useRef({
    raf: 0,
    last: 0,
    /** Seconds since the bars started to grow. */
    clock: 0,
    touched: null as number | null,
    /** The last bar touched: the value fades out on it. */
    seen: 0,
    wide: springs(weights(bars.length, null, swell)),
    tall: springs(bars.map(() => 0)),
  })
  const money = (value: number, short = false) =>
    value.toLocaleString('es-ES', {
      style: 'currency',
      currency,
      maximumFractionDigits: short ? 1 : 0,
      notation: short ? 'compact' : 'standard',
      // Spanish leaves four digits ungrouped (6280); a dashboard reads better with 6.280
      useGrouping: 'always',
    } as Intl.NumberFormatOptions)

  function paint() {
    const s = m.current
    if (!chart.current) return
    const placed = lay(
      s.wide.map((w) => Math.max(0.05, w.at)),
      W,
      GAP,
    )
    const columns = chart.current.querySelectorAll<HTMLElement>('.bars-column')
    placed.forEach(({ x, w }, i) => {
      columns[i].style.transform = `translateX(${x.toFixed(2)}px)`
      columns[i].style.width = `${w.toFixed(2)}px`
      const bar = columns[i].firstElementChild as HTMLElement
      bar.style.height = `${Math.max(0, s.tall[i].at * (H - TOP)).toFixed(2)}px`
    })
    const { x, w } = placed[s.seen]
    // the value stays inside the chart, even over the first and last bars
    const half = (chart.current.querySelector<HTMLElement>('.bars-tag')?.offsetWidth ?? 0) / 2
    chart.current.style.setProperty('--x', `${Math.max(half, Math.min(W - half, x + w / 2)).toFixed(2)}px`)
    chart.current.style.setProperty('--y', `${(H - s.tall[s.seen].at * (H - TOP)).toFixed(2)}px`)
  }

  function advance(dt: number) {
    const s = m.current
    s.clock += dt
    const wide = weights(bars.length, s.touched, set.current.swell)
    const tall = heights(bars.map((bar) => bar.value))
    let moving = false
    s.wide.forEach((spring, i) => {
      if (pull(spring, wide[i], dt, 340, 24)) moving = true
    })
    s.tall.forEach((spring, i) => {
      // they grow one after another from the left
      const born = s.clock > i * 0.045
      if (!born) moving = true
      if (pull(spring, born ? tall[i] : 0, dt, 260, 17)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const tall = heights(bars.map((bar) => bar.value))
      s.wide = springs(weights(bars.length, s.touched, set.current.swell))
      s.tall = springs(tall)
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

  function touch(index: number | null) {
    const s = m.current
    if (index === s.touched) return
    s.touched = index
    // the touched bar stretches up and settles
    if (index !== null) {
      s.tall[index].speed += 1.6
      s.seen = index
      setSeen(index)
    }
    setTouched(index)
    onTouch?.(index)
    run()
  }

  useLayoutEffect(() => {
    set.current = { swell }
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run reads the latest values from refs
  }, [swell])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    run()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- starts the growth once
  }, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * W
    touch(
      barAt(
        lay(
          m.current.wide.map((w) => Math.max(0.05, w.at)),
          W,
          GAP,
        ),
        x,
      ),
    )
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const at = m.current.touched
    const last = bars.length - 1
    const to = {
      ArrowRight: at === null ? 0 : Math.min(last, at + 1),
      ArrowLeft: at === null ? last : Math.max(0, at - 1),
      Home: 0,
      End: last,
    }[event.key]
    if (event.key === 'Escape') touch(null)
    if (to === undefined) return
    event.preventDefault()
    touch(to)
  }

  const total = bars.reduce((sum, bar) => sum + bar.value, 0)
  const bar = touched === null ? null : bars[touched]
  const before = touched ? bars[touched - 1] : null
  const gain = bar && before ? bar.value / before.value - 1 : null

  return (
    <div
      className="bars"
      data-down={(gain !== null && gain < 0) || undefined}
      data-color={{ Grises: undefined, Vivos: 'vivid', Pastel: 'pastel' }[color]}
    >
      <div className="bars-head">
        <span>{bar ? `${title} de ${bar.name}` : title}</span>
        <strong>{money(bar ? bar.value : total)}</strong>
        <p>
          {gain !== null && (
            <span key={touched} className="bars-change">
              <TrendingUp size={14} strokeWidth={2.6} aria-hidden="true" />
              {`${gain < 0 ? '−' : '+'}${Math.abs(gain * 100)
                .toFixed(1)
                .replace('.', ',')} %`}
            </span>
          )}
          <span>{before ? `frente a ${before.name}` : span}</span>
        </p>
      </div>
      <div
        ref={chart}
        className="bars-chart"
        role="slider"
        tabIndex={0}
        aria-label={`${title} ${span}`}
        aria-valuemin={1}
        aria-valuemax={bars.length}
        aria-valuenow={touched === null ? undefined : touched + 1}
        aria-valuetext={bar ? `${bar.name}, ${money(bar.value)}` : `Total, ${money(total)}`}
        data-touched={touched !== null || undefined}
        style={{ width: W, height: H + 22 }}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={() => touch(null)}
        onPointerUp={(event) => event.pointerType !== 'mouse' && touch(null)}
        onPointerCancel={() => touch(null)}
        onKeyDown={onKeyDown}
        onBlur={() => touch(null)}
      >
        {bars.map((item, i) => (
          <div key={item.name} className="bars-column" data-on={i === touched || undefined}>
            <i />
            <span aria-hidden="true">{item.short}</span>
          </div>
        ))}
        <b className="bars-tag" aria-hidden="true">
          {money(bars[seen].value, true)}
        </b>
      </div>
    </div>
  )
}
