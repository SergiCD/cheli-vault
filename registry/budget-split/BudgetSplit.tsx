import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { bump, edges, limits, partAt, percents, pull, resize, rubber, type Spring, valley } from './split'

/*
 * Budget split: one meter of fine marks shared by every part of a budget.
 * Where two parts meet, the marks sink into a soft valley. Drag that edge and
 * the marks under your hand rise to meet it, the part you hold turns to
 * colour, and the parts after it share what is left, each following a little
 * later than the one before, like links of a chain.
 */

const W = 300
/** From one mark to the next, and how many there are. */
const PITCH = 4
const MARKS = W / PITCH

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
  /** One hue per part instead of greys. There are five hues: from the sixth on, they stay grey. */
  color?: 'Grises' | 'Vivos' | 'Pastel'
  onChange?: (shares: readonly number[]) => void
}

const normal = (parts: readonly BudgetPart[]) => {
  const sum = parts.reduce((a, part) => a + part.share, 0) || 1
  return parts.map((part) => part.share / sum)
}

/** The middle of each mark, in pixels from the left. */
const middle = (k: number) => k * PITCH + PITCH / 2

export function BudgetSplit({
  title = 'Presupuesto',
  total = 2400,
  parts,
  currency = 'EUR',
  least = 5,
  bounce = 50,
  color = 'Grises',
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
    /** Where the pointer hovers over the meter, in pixels, while nothing is held. */
    near: null as number | null,
    still: false,
    shown: edges(shares).map((at): Spring => ({ at, speed: 0 })),
    /** How much each mark is lifted towards the hand. */
    lift: Array.from({ length: MARKS }, (): Spring => ({ at: 0, speed: 0 })),
    /** What each mark was painted as last time, so its colour is only touched when it changes. */
    was: [] as string[],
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
    const inner = ends.slice(0, -1).map((end) => end * W)
    const marks = bar.current.querySelectorAll<HTMLElement>('.split-marks i')
    marks.forEach((mark, k) => {
      const x = middle(k)
      const part = partAt(x / W, ends)
      const far = Math.min(...inner.map((edge) => Math.abs(x - edge)), 99)
      mark.style.transform = `scaleY(${(valley(far) * (1 + s.lift[k].at)).toFixed(4)})`
      const now = `${part}${part === s.held ? '*' : ''}`
      if (s.was[k] === now) return
      s.was[k] = now
      mark.dataset.tone = String(part % 4)
      if (part < 5) mark.dataset.series = String(part)
      else delete mark.dataset.series
      mark.toggleAttribute('data-on', part === s.held)
    })
    bar.current.querySelectorAll<HTMLElement>('.split-tag').forEach((tag, i) => {
      const from = i ? ends[i - 1] * W : 0
      const to = ends[i] * W
      tag.style.transform = `translateX(${from.toFixed(2)}px)`
      tag.toggleAttribute('data-thin', to - from < 34)
    })
    bar.current.querySelectorAll<HTMLElement>('.split-edge').forEach((handle, i) => {
      handle.style.transform = `translateX(${inner[i].toFixed(2)}px)`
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
    // the marks rise towards the hand: a lot under a held edge, a little under a passing pointer
    const hand = s.held !== null ? s.shown[s.held].at * W : s.near
    const height = s.held !== null ? 0.45 : 0.2
    s.lift.forEach((spring, k) => {
      const to = hand === null ? 0 : bump(middle(k) - hand, height)
      if (pull(spring, to, dt, 420, 20 - springy * 8)) moving = true
    })
    return moving
  }

  function run() {
    const s = m.current
    if (s.still) {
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
    s.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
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

  const hover = (event: PointerEvent) => {
    const s = m.current
    if (event.pointerType !== 'mouse') return
    s.near = event.type === 'pointerleave' ? null : along(event) * W
    run()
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
    <div
      className="split"
      data-held={held !== null || undefined}
      data-color={{ Grises: undefined, Vivos: 'vivid', Pastel: 'pastel' }[color]}
    >
      <div className="split-head">
        <span>{title}</span>
        <strong>{money(total)}</strong>
      </div>
      <div ref={bar} className="split-meter" style={{ width: W }} onPointerMove={hover} onPointerLeave={hover}>
        <div className="split-tags" aria-hidden="true">
          {parts.map((part, i) => (
            <span key={part.name} className="split-tag" data-on={i === held || undefined}>
              {shown[i]} %
            </span>
          ))}
        </div>
        <div className="split-marks" aria-hidden="true">
          {Array.from({ length: MARKS }, (_, k) => (
            <i key={k} style={{ left: k * PITCH + 1 }} />
          ))}
        </div>
        {parts.slice(0, -1).map((part, i) => (
          <div
            key={part.name}
            className="split-edge"
            data-edge={i}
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
          <li key={part.name} data-tone={i % 4} data-series={i < 5 ? i : undefined} data-on={i === held || undefined}>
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
