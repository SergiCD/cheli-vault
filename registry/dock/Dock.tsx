import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { centres, lens, place, pull, restWidth, type Row, type Spring } from './lens'

/*
 * Dock: the icons swell under the pointer along a soft lens and push the bar
 * wider. Opening an app makes it hop and bounce off the bar, then a dot stays
 * under it. Everything is a spring, and it all rests once the pointer leaves.
 */

const ROW: Row = { size: 34, gap: 6, pad: 7, divider: 13 }
/** Icons are drawn this big and scaled down, so they stay sharp when they grow. */
const DRAWN = 68
/** How far from the pointer the lens still reaches. */
const REACH = 110
/** Room above the bar for grown icons and the name. */
const ROOM = 74

export interface DockApp {
  name: string
  icon: LucideIcon
  /** Starts open, with its dot. */
  open?: boolean
}

interface DockProps {
  /** The last app goes after the divider, like a bin. */
  apps: readonly DockApp[]
  /** How much the icons swell under the pointer, 0 to 100. */
  magnify?: number
  /** Show the name of the app under the pointer. */
  labels?: boolean
  /** The first five icons in the chart hues instead of greys. */
  color?: 'Grises' | 'Color'
  onOpen?: (name: string) => void
}

const springs = (count: number, at: number): Spring[] => Array.from({ length: count }, () => ({ at, speed: 0 }))

export function Dock({ apps, magnify = 60, labels = true, color = 'Color', onOpen }: DockProps) {
  const [open, setOpen] = useState(() => apps.map((app) => !!app.open))
  const [named, setNamed] = useState<number | null>(null)
  /** The last name shown: it stays while the name fades out. */
  const [said, setSaid] = useState(0)
  /** The icon Tab lands on: the last one focused. */
  const [home, setHome] = useState(0)
  const dock = useRef<HTMLDivElement>(null)
  const set = useRef({ magnify })
  const rest = centres(apps.length, ROW)
  const width = restWidth(apps.length, ROW)
  const m = useRef({
    raf: 0,
    last: 0,
    /** The pointer, from the dock's left edge at rest; null when it is away. */
    x: null as number | null,
    size: springs(apps.length, ROW.size),
    /** How high each icon is in its hop; it bounces off the bar. */
    hop: springs(apps.length, 0),
    /** How far in each icon is pressed, 1 at rest. */
    press: springs(apps.length, 1),
    pressed: null as number | null,
    /** The icon whose name shows, and where the name is. */
    named: null as number | null,
    said: 0,
    tag: { at: rest[0], speed: 0 },
  })

  function paint() {
    const s = m.current
    const box = dock.current
    if (!box) return
    const sizes = s.size.map((spring) => spring.at)
    const at = place(sizes, ROW)
    const wide = ROW.pad * 2 + sizes.reduce((a, b) => a + b, 0) + (apps.length - 1) * ROW.gap + ROW.divider
    // the bar grows from its middle, so the dock stays centred
    const left = (width - wide) / 2
    const icons = box.querySelectorAll<HTMLElement>('.dock-icon')
    const dots = box.querySelectorAll<HTMLElement>('.dock-dot')
    at.forEach((centre, i) => {
      const lift = Math.abs(s.hop[i].at)
      // a little squash when it lands fast on the bar
      const squash = lift < 6 ? Math.min(0.14, Math.abs(s.hop[i].speed) / 2600) : 0
      const scale = (sizes[i] / DRAWN) * s.press[i].at
      icons[i].style.transform =
        `translate(${(left + centre - DRAWN / 2).toFixed(2)}px, ${(-lift).toFixed(2)}px) ` +
        `scale(${(scale * (1 + squash)).toFixed(4)}, ${(scale * (1 - squash)).toFixed(4)})`
      dots[i].style.transform = `translateX(${(left + centre).toFixed(2)}px)`
    })
    const last = at.length - 1
    const edge = at[last - 1] + sizes[last - 1] / 2
    box.style.setProperty('--bar-x', `${left.toFixed(2)}px`)
    box.style.setProperty('--bar-w', `${wide.toFixed(2)}px`)
    box.style.setProperty('--divider-x', `${(left + edge + (ROW.gap + ROW.divider) / 2).toFixed(2)}px`)
    const shown = s.named ?? s.said
    box.style.setProperty('--tag-x', `${(left + s.tag.at).toFixed(2)}px`)
    box.style.setProperty('--tag-y', `${(-(sizes[shown] + Math.abs(s.hop[shown].at))).toFixed(2)}px`)
  }

  function advance(dt: number) {
    const s = m.current
    const goal = lens(rest, s.x, set.current.magnify, REACH)
    let moving = false
    s.size.forEach((spring, i) => {
      if (pull(spring, goal[i] * ROW.size, dt, 520, 34)) moving = true
    })
    s.hop.forEach((spring) => {
      if (pull(spring, 0, dt, 200, 6)) moving = true
    })
    s.press.forEach((spring, i) => {
      if (pull(spring, i === s.pressed ? 0.86 : 1, dt, 700, 26)) moving = true
    })
    const at = place(
      s.size.map((spring) => spring.at),
      ROW,
    )
    if (pull(s.tag, at[s.named ?? s.said], dt, 900, 52)) moving = true
    return moving
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const goal = lens(rest, s.x, set.current.magnify, REACH)
      s.size = goal.map((g) => ({ at: g * ROW.size, speed: 0 }))
      s.hop = springs(apps.length, 0)
      s.press = springs(apps.length, 1)
      s.tag = {
        at: place(
          s.size.map((spring) => spring.at),
          ROW,
        )[s.named ?? s.said],
        speed: 0,
      }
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

  /** Points the lens at `x` (rest coordinates) and names the icon under it. */
  function aim(x: number | null) {
    const s = m.current
    s.x = x
    let near: number | null = null
    if (x !== null) {
      const i = rest.reduce((best, centre, j) => (Math.abs(centre - x) < Math.abs(rest[best] - x) ? j : best), 0)
      if (Math.abs(rest[i] - x) < ROW.size / 2 + ROW.gap + ROW.divider) near = i
    }
    // the name appears on its icon, then slides from icon to icon
    if (s.named === null && near !== null)
      s.tag = {
        at: place(
          s.size.map((spring) => spring.at),
          ROW,
        )[near],
        speed: 0,
      }
    s.named = near
    setNamed(near)
    if (near !== null) {
      s.said = near
      setSaid(near)
    }
    run()
  }

  function launch(i: number) {
    const s = m.current
    if (!open[i]) {
      s.hop[i].speed += 420
      setOpen((list) => list.map((was, j) => was || j === i))
    } else s.press[i].speed -= 6
    onOpen?.(apps[i].name)
    run()
  }

  useLayoutEffect(() => {
    set.current = { magnify }
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run reads the latest values from refs
  }, [magnify])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- places the icons once
  }, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    aim(event.clientX - box.left)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: apps.length - 1 }[event.key]
    if (to === undefined || to < 0 || to >= apps.length) return
    event.preventDefault()
    dock.current?.querySelectorAll<HTMLButtonElement>('.dock-icon')[to].focus()
  }

  const press = (i: number | null) => {
    m.current.pressed = i
    run()
  }

  return (
    <div
      ref={dock}
      className="dock"
      role="toolbar"
      aria-label="Dock"
      data-color={color === 'Color' || undefined}
      style={{ width, height: ROW.size + ROW.pad * 2 + ROOM }}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={() => aim(null)}
      onPointerUp={(event) => {
        press(null)
        if (event.pointerType !== 'mouse') aim(null)
      }}
      onPointerCancel={() => {
        press(null)
        aim(null)
      }}
    >
      <div className="dock-bar" />
      <i className="dock-divider" />
      {apps.map((app, i) => (
        <button
          key={app.name}
          type="button"
          className="dock-icon"
          data-hue={i < Math.min(5, apps.length - 1) ? i + 1 : undefined}
          aria-label={open[i] ? `${app.name}, abierta` : app.name}
          tabIndex={i === home ? 0 : -1}
          style={{ width: DRAWN, height: DRAWN }}
          onPointerDown={() => press(i)}
          onClick={() => launch(i)}
          onKeyDown={(event) => onKeyDown(event, i)}
          onFocus={(event) => {
            setHome(i)
            if (event.currentTarget.matches(':focus-visible')) aim(rest[i])
          }}
          onBlur={() => aim(null)}
        >
          <app.icon size={30} strokeWidth={1.9} aria-hidden="true" />
        </button>
      ))}
      {apps.map((app, i) => (
        <i key={app.name} className="dock-dot" data-on={open[i] || undefined} />
      ))}
      {labels && (
        <span className="dock-tag" data-on={named !== null || undefined} aria-hidden="true">
          {apps[said].name}
        </span>
      )}
    </div>
  )
}
