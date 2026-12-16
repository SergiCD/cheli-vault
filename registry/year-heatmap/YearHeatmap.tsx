import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Flame } from 'lucide-react'
import { calendar, dayAt, levels, pull, type Spring, streaks } from './heat'

/*
 * Year heat map: a year of a habit in twelve small months. The day you touch
 * swells with its neighbours, the other months step back, and the header
 * reads that day and its month. The year fills in day by day when it appears.
 */

const CELL = 7
const STEP = 9
const LABEL = 16
const MONTH_W = 7 * STEP - (STEP - CELL)
const MONTH_H = LABEL + 6 * STEP - (STEP - CELL)
const GAP = 12
const W = 4 * MONTH_W + 3 * GAP
const H = 3 * MONTH_H + 2 * GAP
const MONTHS = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')

interface YearHeatmapProps {
  /** One value per day of `year`, from 1 January. */
  values: readonly number[]
  year?: number
  title?: string
  /** What is counted, in plural, e.g. `páginas`. */
  unit?: string
  /** How much the touched day swells, 0 to 100. */
  swell?: number
  /** The days in shades of the lime instead of greys. */
  color?: 'Grises' | 'Color'
  onTouch?: (day: number | null) => void
}

const number = (value: number) => value.toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)

export function YearHeatmap({
  values,
  year = 2026,
  title = 'Lectura',
  unit = 'páginas',
  swell = 60,
  color = 'Color',
  onTouch,
}: YearHeatmapProps) {
  const days = useMemo(() => calendar(year), [year])
  const spots = useMemo(
    () =>
      days.map((day) => ({
        month: day.month,
        x: (day.month % 4) * (MONTH_W + GAP) + day.col * STEP,
        y: Math.floor(day.month / 4) * (MONTH_H + GAP) + LABEL + day.row * STEP,
      })),
    [days],
  )
  const shade = useMemo(() => levels(values), [values])
  const [touched, setTouched] = useState<number | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const set = useRef({ swell })
  const m = useRef({
    raf: 0,
    last: 0,
    /** Seconds since the year started to fill in. */
    clock: 0,
    touched: null as number | null,
    /** The day with a ring, as painted. */
    ringed: null as number | null,
    size: days.map((): Spring => ({ at: 0, speed: 0 })),
    /** How present each month is: the others step back while one is touched. */
    fade: MONTHS.map((): Spring => ({ at: 1, speed: 0 })),
  })

  /** How big each day wants to be. */
  function goals() {
    const s = m.current
    const fat = 1 + (set.current.swell / 100) * 1.8
    const on = s.touched === null ? null : days[s.touched]
    return days.map((day, i) => {
      // they appear one after another, a month in about a twelfth of a second
      if (s.clock < i * 0.0022) return 0
      if (!on || day.month !== on.month) return 1
      const far = Math.max(Math.abs(day.col - on.col), Math.abs(day.row - on.row))
      return far === 0 ? fat : far === 1 ? 1 + (fat - 1) * 0.22 : 1
    })
  }

  function paint() {
    const s = m.current
    if (!grid.current) return
    const cells = grid.current.querySelectorAll<HTMLElement>('.heat-day')
    const labels = grid.current.querySelectorAll<HTMLElement>('.heat-month')
    s.size.forEach((spring, i) => {
      cells[i].style.transform = `scale(${Math.max(0, spring.at).toFixed(3)})`
      cells[i].style.opacity = s.fade[days[i].month].at.toFixed(3)
    })
    labels.forEach((label, month) => {
      label.style.opacity = s.fade[month].at.toFixed(3)
    })
    if (s.ringed !== s.touched) {
      if (s.ringed !== null) delete cells[s.ringed].dataset.on
      if (s.touched !== null) cells[s.touched].dataset.on = ''
      s.ringed = s.touched
    }
  }

  function advance(dt: number) {
    const s = m.current
    s.clock += dt
    const goal = goals()
    const month = s.touched === null ? null : days[s.touched].month
    let moving = s.clock < days.length * 0.0022
    s.size.forEach((spring, i) => {
      if (pull(spring, goal[i], dt, 600, 22)) moving = true
    })
    s.fade.forEach((spring, i) => {
      if (pull(spring, month === null || month === i ? 1 : 0.38, dt, 260, 32)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.clock = 99
      const goal = goals()
      const month = s.touched === null ? null : days[s.touched].month
      s.size = goal.map((at) => ({ at, speed: 0 }))
      s.fade = MONTHS.map((_, i) => ({ at: month === null || month === i ? 1 : 0.38, speed: 0 }))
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
    // the touched day pops a little past its size
    if (index !== null) s.size[index].speed += 9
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- starts filling in once
  }, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left - CELL / 2
    const y = event.clientY - box.top - CELL / 2
    // the month whose box (and half the gap around it) holds the point
    const col = Math.max(0, Math.min(3, Math.floor((x + CELL / 2 + GAP / 2) / (MONTH_W + GAP))))
    const row = Math.max(0, Math.min(2, Math.floor((y + CELL / 2 + GAP / 2) / (MONTH_H + GAP))))
    touch(dayAt(spots, x, y, row * 4 + col))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const at = m.current.touched
    const last = days.length - 1
    const from = at ?? 0
    const to = {
      ArrowRight: from + 1,
      ArrowLeft: from - 1,
      ArrowDown: from + 7,
      ArrowUp: from - 7,
      Home: 0,
      End: last,
    }[event.key]
    if (event.key === 'Escape') touch(null)
    if (to === undefined) return
    event.preventDefault()
    touch(at === null ? 0 : Math.max(0, Math.min(last, to)))
  }

  const total = values.reduce((sum, value) => sum + value, 0)
  const { longest, current } = streaks(values)
  const day = touched === null ? null : days[touched]
  const monthTotal = day ? values.reduce((sum, value, i) => (days[i]?.month === day.month ? sum + value : sum), 0) : 0
  const said = (value: number) => `${number(value)} ${unit}`
  const long = (date: Date) => date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="heat" data-color={color === 'Color' || undefined}>
      <div className="heat-head">
        <span>{day ? long(day.date) : `${title} en ${year}`}</span>
        <strong>{said(day ? (values[touched!] ?? 0) : total)}</strong>
        <p>
          {day ? (
            <span>{`${long(day.date).split(' de ')[1]}: ${said(monthTotal)}`}</span>
          ) : (
            <>
              <span className="heat-streak">
                <Flame size={13} strokeWidth={2.4} aria-hidden="true" />
                {`${current} días seguidos`}
              </span>
              <span>{`la racha más larga, ${longest}`}</span>
            </>
          )}
        </p>
      </div>
      <div
        ref={grid}
        className="heat-grid"
        role="slider"
        tabIndex={0}
        aria-label={`${title} en ${year}`}
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={touched === null ? undefined : touched + 1}
        aria-valuetext={day ? `${long(day.date)}, ${said(values[touched!] ?? 0)}` : `Total, ${said(total)}`}
        style={{ width: W, height: H }}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={() => touch(null)}
        onPointerUp={(event) => event.pointerType !== 'mouse' && touch(null)}
        onPointerCancel={() => touch(null)}
        onKeyDown={onKeyDown}
        onBlur={() => touch(null)}
      >
        {MONTHS.map((name, month) => (
          <span
            key={name}
            className="heat-month"
            aria-hidden="true"
            style={{ left: (month % 4) * (MONTH_W + GAP), top: Math.floor(month / 4) * (MONTH_H + GAP) }}
          >
            {name}
          </span>
        ))}
        {spots.map((spot, i) => (
          <i
            key={i}
            className="heat-day"
            data-level={shade[i] ?? 0}
            style={{ left: spot.x, top: spot.y, transform: 'scale(0)' }}
          />
        ))}
      </div>
      <div className="heat-key" aria-hidden="true">
        <span>Menos</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <i key={level} data-level={level} />
        ))}
        <span>Más</span>
      </div>
    </div>
  )
}
