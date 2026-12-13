import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Box, rowAt, spanOf } from './funnel'

/*
 * Genie: pictures kept in a tray. Opening one pours it out of its slot, up a
 * funnel that widens into the picture, and its corners flare and settle like
 * jelly. Putting it away sucks it back in and the slot gulps. It is drawn row
 * by row, so you can also grab the picture and pour it in by hand.
 */

const W = 300
const H = 338
const ROOM = 24
const SLOT = 52
const GAP = 10
const TRAY = 8
const WINDOW: Box = { x: 12, y: 18, w: 276, h: 207 }
const ROUND = 26
const SOFT = 17
const SLOT_Y = H - TRAY - SLOT - 2

export interface GenieItem {
  title: string
  src: string
  /** Which part stays when it is cropped, from 0, the top, to 1, the bottom. */
  focus?: number
}

interface GenieProps {
  items?: readonly GenieItem[]
  /** The picture that starts open, counting from 1; 0 for none. */
  open?: number
  /** How fast it pours: 1 is its own pace. */
  speed?: number
  /** How much it wobbles when it lands, 0 to 100. */
  bounce?: number
  onOpen?: (open: number) => void
}

const PHOTOS: readonly GenieItem[] = [
  { title: 'Canoa', src: '/img/pixel-compare.jpg' },
  { title: 'Cumbre', src: '/img/image-accordion-4.jpg' },
  { title: 'Desierto', src: '/img/cursor-badge.jpg' },
  { title: 'Pradera', src: '/img/wobble-lens.jpg', focus: 0.95 },
]

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Pull a spring towards `goal`; true while it still moves. */
function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.0015) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < rest && Math.abs(s.speed) < rest * 10) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

/** A picture cut to the window, corners and all, ready to be drawn in rows. */
function cut(image: HTMLImageElement, focus: number, dpr: number) {
  const sheet = document.createElement('canvas')
  sheet.width = WINDOW.w * dpr
  sheet.height = WINDOW.h * dpr
  const ctx = sheet.getContext('2d')
  if (!ctx) return sheet
  ctx.beginPath()
  ctx.roundRect(0, 0, sheet.width, sheet.height, ROUND * dpr)
  ctx.clip()
  const zoom = Math.max(sheet.width / image.naturalWidth, sheet.height / image.naturalHeight)
  const [w, h] = [image.naturalWidth * zoom, image.naturalHeight * zoom]
  ctx.drawImage(image, (sheet.width - w) / 2, (sheet.height - h) * focus, w, h)
  return sheet
}

export function Genie({ items = PHOTOS, open = 1, speed = 1, bounce = 55, onOpen }: GenieProps) {
  const [at, setAt] = useState(open - 1)
  const [told, setTold] = useState(open)
  if (told !== open) {
    setTold(open)
    setAt(open - 1)
  }
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = useRef({ at, speed, bounce })
  const wide = items.length * SLOT + (items.length - 1) * GAP
  const slotOf = (i: number): Box => ({ x: (W - wide) / 2 + i * (SLOT + GAP), y: SLOT_Y, w: SLOT, h: SLOT })
  const slots = useRef<Box[]>([])

  const m = useRef({
    raf: 0,
    /** Per picture: the funnel, its head going down it, its slot's gulp, and whether it is out. */
    all: items.map((_, i) => ({
      neck: spring(i === at ? 0 : 1),
      sink: spring(i === at ? 0 : 1),
      gulp: spring(),
      out: i === at,
      sheet: null as HTMLCanvasElement | null,
    })),
    /** The tray, pushed down by what falls into it. */
    tray: spring(),
    /** A hand on the open picture: how far it has pulled it. */
    held: null as null | { x: number; y: number; dx: number; dy: number; time: number; fast: number },
    sway: spring(),
  })

  function paint() {
    const s = m.current
    const ctx = canvas.current?.getContext('2d')
    const box = root.current
    if (!ctx || !canvas.current || !box) return
    const dpr = canvas.current.width / (W + ROOM * 2)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.current.width, canvas.current.height)
    ctx.setTransform(dpr, 0, 0, dpr, ROOM * dpr, ROOM * dpr)

    // the one coming out goes over the one going in
    const order = s.all.map((_, i) => i).sort((a, b) => Number(a === set.current.at) - Number(b === set.current.at))
    for (const i of order) {
      const { neck, sink, out, sheet } = s.all[i]
      if (!out || !sheet) continue
      const to = { ...slots.current[i], y: slots.current[i].y + s.tray.at }
      const pour = { from: { ...WINDOW, x: WINDOW.x + s.sway.at }, to, neck: neck.at, sink: sink.at }
      if (neck.at === 0 && sink.at === 0 && s.sway.at === 0) {
        ctx.drawImage(sheet, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h)
        continue
      }
      const { top, bottom } = spanOf(pour)
      const tall = Math.max(1, bottom - top)
      const row = 1 / dpr
      const sliver = (sheet.height / tall) * row
      ctx.save()
      // inside the slot it takes the slot's round corners
      if (neck.at > 0.9) {
        const mouth = new Path2D()
        mouth.rect(-ROOM, -ROOM, W + ROOM * 2, to.y + SOFT + ROOM)
        mouth.roundRect(to.x, to.y, to.w, to.h, SOFT)
        ctx.clip(mouth)
      }
      for (let y = Math.round(top * dpr) / dpr; y < bottom; y += row) {
        const v = (y + row / 2 - top) / tall
        if (v < 0 || v >= 1) continue
        const { x, w } = rowAt(y, pour)
        const from = Math.min(sheet.height - sliver, v * sheet.height)
        ctx.drawImage(sheet, 0, Math.max(0, from), sheet.width, Math.max(1, sliver), x, y, w, row)
      }
      ctx.restore()
    }

    box.style.setProperty('--tray', `${s.tray.at.toFixed(2)}px`)
    box.querySelectorAll<HTMLElement>('.genie-slot').forEach((el, i) => {
      const { gulp, out } = s.all[i]
      el.style.transform = `scale(${(1 + gulp.at).toFixed(4)}, ${(1 - gulp.at * 0.8).toFixed(4)})`
      el.toggleAttribute('data-out', out)
    })
  }

  function advance(dt: number) {
    const s = m.current
    const { at, speed, bounce } = set.current
    const t = dt * speed
    const loose = bounce / 100
    let moving = pull(s.tray, 0, 420, 15, dt, 0.02)
    const { held } = s
    moving = pull(s.sway, held ? held.dx * 0.32 : 0, 260, held ? 26 : 13, dt, 0.02) || moving
    const leaving = s.all.some((p, i) => i !== at && p.out && p.sink.at < 0.45)
    s.all.forEach((p, i) => {
      moving = pull(p.gulp, 0, 380, 13, dt) || moving
      if (i === at) {
        // the next one waits until the last has cleared the window
        if (!p.out && leaving) {
          moving = true
          return
        }
        if (!p.out) {
          p.out = true
          p.gulp.speed = -5
          s.tray.speed -= 90
        }
        if (held) {
          const by = held.dy / 150
          moving = pull(p.neck, by > 0 ? clamp(by, 0, 1) : by * 0.5, 420, 34, dt) || moving
          moving = pull(p.sink, clamp((by - 0.55) * 0.5, 0, 0.45), 420, 34, dt) || moving
          return
        }
        // the head shoots up first, and only then the funnel opens
        moving = pull(p.sink, 0, 150, 17 - loose * 3, t) || moving
        moving = pull(p.neck, p.sink.at > 0.4 ? 1 : 0, 170, 23 - loose * 14, t) || moving
        return
      }
      if (!p.out) return
      moving = true
      pull(p.neck, 1.02, 190, 22, t)
      // nothing holds the head until the funnel is there; then it falls, faster and faster
      if (p.neck.at > 0.5) p.sink.speed += (5 + p.sink.at * 34) * t
      else pull(p.sink, 0, 150, 17, t)
      p.sink.at += p.neck.at > 0.5 ? p.sink.speed * t : 0
      if (p.sink.at < 0.97) return
      p.out = false
      p.neck = spring(1)
      p.sink = spring(1)
      p.gulp.speed = 8.5
      s.tray.speed += 190
    })
    return moving
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let before = 0
    const tick = (now: number) => {
      const passed = clamp((now - (before || now - 16)) / 1000, 0.001, 0.034)
      before = now
      let moving = false
      if (still) {
        s.all.forEach((p, i) => {
          p.out = i === set.current.at
          p.neck = spring(p.out ? 0 : 1)
          p.sink = spring(p.out ? 0 : 1)
        })
        s.sway = spring()
      } else {
        const turns = Math.ceil(passed / 0.006)
        for (let i = 0; i < turns; i++) moving = advance(passed / turns)
      }
      paint()
      s.raf = moving || (s.held && !still) ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = (W + ROOM * 2) * dpr
    el.height = (H + ROOM * 2) * dpr
    slots.current = items.map((_, i) => slotOf(i))
    let gone = false
    items.forEach(({ src, focus = 0.5 }, i) => {
      const image = new Image()
      image.onload = () => {
        if (gone || !m.current.all[i]) return
        m.current.all[i].sheet = cut(image, focus, dpr)
        paint()
      }
      image.src = src
    })
    return () => {
      gone = true
    }
    // all of it comes from the items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items])

  useLayoutEffect(() => {
    set.current = { at, speed, bounce }
    paint()
    wake()
    // both read everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, speed, bounce])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  /** Put the open one away from the keyboard: its handle goes with it, so its slot takes the focus. */
  function shut() {
    root.current?.querySelectorAll<HTMLElement>('.genie-slot')[at].focus()
    show(at)
  }

  function show(i: number) {
    const next = i === at ? -1 : i
    setAt(next)
    onOpen?.(next + 1)
  }

  function grab(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    m.current.held = { x: event.clientX, y: event.clientY, dx: 0, dy: 0, time: event.timeStamp, fast: 0 }
    wake()
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    const { held } = m.current
    if (!held) return
    const dy = event.clientY - held.y
    const passed = Math.max(1, event.timeStamp - held.time)
    held.fast = held.fast * 0.6 + ((dy - held.dy) / passed) * 0.4
    held.time = event.timeStamp
    held.dx = event.clientX - held.x
    held.dy = dy
  }

  function drop(away: boolean) {
    const { held } = m.current
    if (!held) return
    m.current.held = null
    wake()
    // a press puts it away; so does a long or a quick pull down
    const pressed = Math.hypot(held.dx, held.dy) < 5
    if (away && (pressed || held.dy > 80 || (held.dy > 20 && held.fast > 0.6))) show(at)
  }

  return (
    <div
      ref={root}
      className="genie"
      style={{ width: W, height: H }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && at >= 0) shut()
      }}
    >
      <div className="genie-tray" style={{ padding: TRAY, gap: GAP, borderRadius: 26 }}>
        {items.map((item, i) => (
          <button
            key={item.title}
            type="button"
            className="genie-slot"
            style={{ width: SLOT, height: SLOT }}
            aria-pressed={i === at}
            aria-label={i === at ? `Guardar «${item.title}»` : `Abrir «${item.title}»`}
            onClick={() => show(i)}
          >
            <img
              src={item.src}
              alt=""
              draggable={false}
              style={{ objectPosition: `50% ${(item.focus ?? 0.5) * 100}%` }}
            />
          </button>
        ))}
      </div>
      <canvas ref={canvas} style={{ inset: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} aria-hidden="true" />
      {at >= 0 && (
        <button
          type="button"
          className="genie-window"
          style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.w, height: WINDOW.h, borderRadius: ROUND }}
          aria-label={`Guardar «${items[at].title}» en la bandeja`}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={() => drop(true)}
          onPointerCancel={() => drop(false)}
          // pointers are handled above; this is the keyboard's press
          onClick={(event) => event.detail === 0 && shut()}
        />
      )}
      <span className="genie-sr" aria-live="polite">
        {at >= 0 ? `«${items[at].title}» abierta` : 'Todas las fotos están en la bandeja'}
      </span>
    </div>
  )
}
