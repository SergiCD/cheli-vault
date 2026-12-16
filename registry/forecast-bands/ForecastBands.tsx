import { type KeyboardEvent, type PointerEvent, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { band, forecast, line, pull, readAt, type Spring } from './fan'

/*
 * Forecast bands: what is known, then what is guessed. The guess starts as a
 * thin dashed line; look further ahead and its bands open behind your finger
 * like a fan, wider the further you look.
 */

const W = 280
const H = 140
const AIR = 12
/** How many points draw the bands. */
const FINE = 40

export interface Month {
  /** Its full name, e.g. `marzo de 2027`. */
  name: string
  /** Under the chart, e.g. `mar`. */
  short: string
  value: number
}

interface ForecastBandsProps {
  title?: string
  /** What is known, ending today. */
  past: readonly Month[]
  /** The middle guess for each month ahead. */
  ahead: readonly Month[]
  currency?: string
  /** How unsure each month ahead is, in % of the value. */
  doubt?: number
  /** How much the bands flutter as they open, 0 to 100. */
  bounce?: number
  /** The guess in vivid or pastel colour; in greys, in ink like the rest. */
  color?: 'Grises' | 'Vivos' | 'Pastel'
}

export function ForecastBands({
  title = 'Ingresos',
  past,
  ahead,
  currency = 'EUR',
  doubt = 5,
  bounce = 50,
  color = 'Vivos',
}: ForecastBandsProps) {
  const [month, setMonth] = useState<number | null>(null)
  const id = useId()
  const chart = useRef<HTMLDivElement>(null)
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    /** Where the finger is, in months from the first. */
    reading: null as number | null,
    open: Array.from({ length: FINE + 1 }, (): Spring => ({ at: 0, speed: 0 })),
  })

  const today = past.length - 1
  const count = past.length + ahead.length
  const guess = useMemo(
    () =>
      forecast(
        past[today].value,
        ahead.map((it) => it.value),
        doubt / 100,
      ),
    [past, ahead, today, doubt],
  )
  // the scale holds the bands fully open, so nothing moves when they open
  const [low, high] = useMemo(() => {
    const all = [
      ...past.map((it) => it.value),
      ...guess.middle.map((v, k) => v - guess.most[k]),
      ...guess.middle.map((v, k) => v + guess.most[k]),
    ]
    return [Math.min(...all), Math.max(...all)]
  }, [past, guess])
  const xOf = (at: number) => (at / (count - 1)) * W
  const yOf = (value: number) => H - AIR - ((value - low) / (high - low || 1)) * (H - AIR * 2)
  const known = line(past.map((it, i) => [xOf(i), yOf(it.value)]))
  const middle = line(guess.middle.map((v, k) => [xOf(today + k), yOf(v)]))

  const money = (value: number) =>
    value.toLocaleString('es-ES', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      useGrouping: 'always',
    } as Intl.NumberFormatOptions)

  function paint() {
    const s = m.current
    if (!chart.current) return
    const points = s.open.map((open, k) => {
      const at = k / FINE
      const mid = readAt(guess.middle, at)
      return {
        x: xOf(today + at * ahead.length),
        mid,
        half: readAt(guess.half, at) * open.at,
        most: readAt(guess.most, at) * open.at,
      }
    })
    const edge = (sign: number, key: 'half' | 'most') => points.map((p) => [p.x, yOf(p.mid + sign * p[key])] as const)
    const [most, half] = chart.current.querySelectorAll<SVGPathElement>('.fan-band')
    most.setAttribute('d', band(edge(1, 'most'), edge(-1, 'most')))
    half.setAttribute('d', band(edge(1, 'half'), edge(-1, 'half')))
  }

  function advance(dt: number) {
    const s = m.current
    const springy = set.current.bounce / 100
    let moving = false
    s.open.forEach((spring, k) => {
      const reached = s.reading !== null && today + (k / FINE) * ahead.length <= s.reading + 0.001
      if (pull(spring, reached ? 1 : 0, dt, reached ? 210 : 150, reached ? 20 - springy * 14 : 22)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.open.forEach((spring, k) => {
        spring.at = s.reading !== null && today + (k / FINE) * ahead.length <= s.reading ? 1 : 0
        spring.speed = 0
      })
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

  function read(at: number | null) {
    const s = m.current
    s.reading = at === null ? null : Math.max(0, Math.min(count - 1, at))
    const near = s.reading === null ? null : Math.round(s.reading)
    if (near !== month) setMonth(near)
    run()
  }

  useLayoutEffect(() => {
    set.current = { bounce }
  }, [bounce])

  useLayoutEffect(() => {
    paint()
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redraws when the guess changes
  }, [guess])

  useLayoutEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    read(((event.clientX - box.left) / box.width) * (count - 1))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const at = month ?? today
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: count - 1 }[event.key]
    if (event.key === 'Escape') read(null)
    if (to === undefined) return
    event.preventDefault()
    read(to)
  }

  // what the header says
  const ahead1 = month !== null && month > today ? month - today : 0
  const shown = month === null ? past[today] : month <= today ? past[month] : ahead[ahead1 - 1]
  const spread = ahead1 ? guess.most[ahead1] : 0
  const value = ahead1 ? guess.middle[ahead1] : shown.value
  const bead = month === null ? null : { x: xOf(month), y: yOf(value) }

  return (
    <div
      className="fan"
      data-ahead={ahead1 > 0 || undefined}
      data-mono={color === 'Grises' || undefined}
      data-color={color === 'Pastel' ? 'pastel' : undefined}
    >
      <div className="fan-head">
        <span>{month === null ? title : `${title} · ${shown.name}`}</span>
        <strong>{money(value)}</strong>
        <p>
          {ahead1 > 0 ? (
            <>
              <span key={ahead1} className="fan-spread">
                ± {Math.round((spread / value) * 100)} %
              </span>
              <span>
                entre {money(value - spread)} y {money(value + spread)}
              </span>
            </>
          ) : (
            <span>{month === null ? `${shown.name}, hoy` : 'real'}</span>
          )}
        </p>
      </div>
      <div
        ref={chart}
        className="fan-chart"
        role="slider"
        tabIndex={0}
        aria-label={`${title}, real y previsto`}
        aria-valuemin={0}
        aria-valuemax={count - 1}
        aria-valuenow={month ?? today}
        aria-valuetext={
          ahead1
            ? `${shown.name}, previsto ${money(value)}, entre ${money(value - spread)} y ${money(value + spread)}`
            : `${shown.name}, ${money(value)}`
        }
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
            <linearGradient id={`${id}fade`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="currentColor" stopOpacity="1" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <line className="fan-today" x1={xOf(today)} x2={xOf(today)} y1={0} y2={H} />
          <path className="fan-band" fill={`url(#${id}fade)`} opacity={0.16} />
          <path className="fan-band" fill={`url(#${id}fade)`} opacity={0.3} />
          <path className="fan-middle" d={middle} />
          <path className="fan-known" d={known} />
        </svg>
        {bead && <i className="fan-bead" style={{ translate: `${bead.x}px ${bead.y}px` }} />}
        <div className="fan-axis" aria-hidden="true">
          <span>{past[0].short}</span>
          <span style={{ left: xOf(today) }}>hoy</span>
          <span>{ahead[ahead.length - 1].short}</span>
        </div>
      </div>
    </div>
  )
}
