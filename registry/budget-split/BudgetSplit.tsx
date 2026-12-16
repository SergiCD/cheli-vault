import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { edges, limits, percents, pull, resize, rubber, type Spring } from './split'

/*
 * Budget split: one bar shared by every part of a budget. Drag the edge
 * after a part and the parts after it share what is left, each following a
 * little later than the one before, like links of a chain.
 */

const W = 300
/** The space between two parts. */
const GAP = 6

export interface BudgetPart {
  name: string
  /** Its share of the budget, any scale: they are added up and divided. */
  share: number
}

interface BudgetSplitProps {
  title?: string
  /** The whole budget. */
  total?: number
  parts: readonly BudgetPart[]
  currency?: string
  /** The smallest a part can be, in %. */
  least?: number
  /** How springy the parts are when they follow, 0 to 100. */
  bounce?: number
  onChange?: (shares: readonly number[]) => void
}

const normal = (parts: readonly BudgetPart[]) => {
  const sum = parts.reduce((a, part) => a + part.share, 0) || 1
  return parts.map((part) => part.share / sum)
}

export function BudgetSplit({
  title = 'Presupuesto',
  total = 2400,
  parts,
  currency = 'EUR',
  least = 5,
  bounce = 50,
  onChange,
}: BudgetSplitProps) {
  const [shares, setShares] = useState(() => normal(parts))
  const [held, setHeld] = useState<number | null>(null)
  const bar = useRef<HTMLDivElement>(null)
  const set = useRef({ bounce, least })
  const m = useRef({
    raf: 0,
    last: 0,
    shares,
    held: null as number | null,
    /** Where the held edge is drawn: past its limit it stretches. */
    raw: 0,
    shown: edges(shares).map((at): Spring => ({ at, speed: 0 })),
  })
  const money = (value: number) =>
    value.toLocaleString('es-ES', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      useGrouping: 'always',
    } as Intl.NumberFormatOptions)

  function paint() {
    const s = m.current
    if (!bar.current) return
    const ends = s.shown.map((spring) => spring.at)
    const pieces = bar.current.querySelectorAll<HTMLElement>('.split-part')
    const handles = bar.current.querySelectorAll<HTMLElement>('.split-edge')
    pieces.forEach((piece, i) => {
      const from = i ? ends[i - 1] * W + GAP / 2 : 0
      const to = i < ends.length - 1 ? ends[i] * W - GAP / 2 : W
      piece.style.transform = `translateX(${from.toFixed(2)}px)`
      piece.style.width = `${Math.max(0, to - from).toFixed(2)}px`
      piece.toggleAttribute('data-thin', to - from < 36)
    })
    handles.forEach((handle, i) => {
      handle.style.transform = `translateX(${(ends[i] * W).toFixed(2)}px)`
    })
  }

  function advance(dt: number) {
    const s = m.current
    const goal = edges(s.shares)
    const springy = set.current.bounce / 100
    let moving = false
    s.shown.forEach((spring, i) => {
      if (i === s.shares.length - 1) return
      if (i === s.held) {
        if (pull(spring, s.raw, dt, 2400, 90)) moving = true
        return
      }
      // the further from the held edge, the later it follows
      const far = s.held === null ? 0 : Math.max(0, i - s.held)
      if (pull(spring, goal[i], dt, 520 / (1 + far * 0.9), 34 - springy * 22)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const goal = edges(s.shares)
      s.shown.forEach((spring, i) => {
        spring.at = i === s.held ? s.raw : goal[i]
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

  function move(i: number, to: number) {
    const s = m.current
    const min = set.current.least / 100
    const [low, high] = limits(s.shares, i, min)
    s.raw = rubber(to, low, high)
    s.shares = resize(s.shares, i, to, min)
    setShares(s.shares)
    onChange?.(s.shares)
    run()
  }

  function hold(i: number | null) {
    const s = m.current
    if (i === null && s.held !== null) s.raw = edges(s.shares)[s.held]
    s.held = i
    setHeld(i)
    run()
  }

  useLayoutEffect(() => {
    set.current = { bounce, least }
  }, [bounce, least])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only draws the first frame
  }, [])

  const along = (event: PointerEvent) => {
    const box = bar.current!.getBoundingClientRect()
    return (event.clientX - box.left) / box.width
  }

  const grab = (i: number) => (event: PointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    m.current.raw = edges(m.current.shares)[i]
    hold(i)
  }

  const drag = (i: number) => (event: PointerEvent<HTMLDivElement>) => {
    if (m.current.held === i) move(i, along(event))
  }

  const onKeyDown = (i: number) => (event: KeyboardEvent) => {
    const s = m.current
    const step = event.shiftKey ? 0.05 : 0.01
    const at = edges(s.shares)[i]
    const [low, high] = limits(s.shares, i, set.current.least / 100)
    const to = {
      ArrowRight: at + step,
      ArrowUp: at + step,
      ArrowLeft: at - step,
      ArrowDown: at - step,
      Home: low,
      End: high,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    move(i, to)
  }

  const shown = percents(shares)

  return (
    <div className="split" data-held={held !== null || undefined}>
      <div className="split-head">
        <span>{title}</span>
        <strong>{money(total)}</strong>
      </div>
      <div ref={bar} className="split-bar" style={{ width: W }}>
        {parts.map((part, i) => (
          <div key={part.name} className="split-part" data-tone={i % 4} data-on={i === held || undefined}>
            <span>{shown[i]} %</span>
          </div>
        ))}
        {parts.slice(0, -1).map((part, i) => (
          <div
            key={part.name}
            className="split-edge"
            role="slider"
            tabIndex={0}
            aria-label={`Borde entre ${part.name} y ${parts[i + 1].name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={shown[i]}
            aria-valuetext={`${part.name} ${shown[i]} %, ${money(shares[i] * total)}`}
            data-held={i === held || undefined}
            onPointerDown={grab(i)}
            onPointerMove={drag(i)}
            onPointerUp={() => hold(null)}
            onPointerCancel={() => hold(null)}
            onKeyDown={onKeyDown(i)}
          >
            <i />
          </div>
        ))}
      </div>
      <ul className="split-list">
        {parts.map((part, i) => (
          <li key={part.name} data-tone={i % 4} data-on={i === held || undefined}>
            <i aria-hidden="true" />
            <span>{part.name}</span>
            <b>{shown[i]} %</b>
            <span>{money(shares[i] * total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
