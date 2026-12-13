import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { between, frame, type Place, slot, STAGE, stepAside, wayUp } from './swap'

/*
 * Photo swap: one photo in the frame and the rest waiting below. Take a small
 * one and pull it up: it grows in your hand while the big one shrinks and
 * goes round it to its own slot. Let go half way and it finishes, or goes
 * back. Press one and it does it all by itself.
 */

export interface SwapPhoto {
  title: string
  src: string
}

interface PhotoSwapProps {
  photos: readonly SwapPhoto[]
  /** The one in the frame at first, counting from 0. */
  start?: number
  /** How loosely they land, 0 to 100. */
  bounce?: number
  onChange?: (index: number) => void
}

const KEYS = ['x', 'y', 'w', 'h', 'r'] as const

interface Print {
  at: Place
  speed: Place
  /** It tilts towards where it is going. */
  tilt: number
}

export function PhotoSwap({ photos, start = 0, bounce = 50, onChange }: PhotoSwapProps) {
  const [main, setMain] = useState(start)
  const root = useRef<HTMLDivElement>(null)
  const prints = useRef<(HTMLButtonElement | null)[]>([])
  const set = useRef({ bounce })
  const m = useRef({
    raf: 0,
    last: 0,
    main: start,
    /** The one that just left the frame: it stays above the rest until it lands. */
    leaving: -1,
    all: photos.map((_, i): Print => {
      const at = i === start ? frame() : slot(i, photos.length)
      return { at, speed: { x: 0, y: 0, w: 0, h: 0, r: 0 }, tilt: 0 }
    }),
    hand: null as null | {
      i: number
      x0: number
      y0: number
      x: number
      y: number
      vy: number
      time: number
      moved: boolean
    },
    pressed: false,
  })

  /** Where a photo wants to be right now. */
  function goalOf(i: number): Place {
    const s = m.current
    const { hand } = s
    const home = slot(i, photos.length)
    if (!hand?.moved) return i === s.main ? frame() : home
    const from = slot(hand.i, photos.length)
    const p = wayUp(from, hand.x, hand.y)
    if (i === hand.i) return { ...between(from, frame(), p), x: hand.x, y: hand.y }
    // the big one makes way as the other comes
    return i === s.main ? stepAside(home, Math.min(1, p * 1.15), from) : home
  }

  function paint() {
    const s = m.current
    s.all.forEach(({ at, tilt }, i) => {
      const el = prints.current[i]
      if (!el) return
      const [w, h] = [Math.max(20, at.w), Math.max(20, at.h)]
      el.style.width = `${w.toFixed(2)}px`
      el.style.height = `${h.toFixed(2)}px`
      el.style.borderRadius = `${Math.max(4, at.r).toFixed(1)}px`
      el.style.transform = `translate(${(at.x - w / 2).toFixed(2)}px, ${(at.y - h / 2).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`
      el.style.zIndex = i === s.hand?.i ? '4' : i === s.leaving ? '3' : i === s.main ? '2' : '1'
    })
  }

  function advance(dt: number) {
    const s = m.current
    let moving = false
    const loose = set.current.bounce / 100
    s.all.forEach((print, i) => {
      const goal = goalOf(i)
      const held = s.hand?.i === i && s.hand.moved
      // in the hand it keeps up; the one coming home is a bit lazier
      const stiff = held ? 900 : i === s.leaving ? 150 : 210
      const drag = held ? 52 : 2 * Math.sqrt(stiff) * (1.02 - loose * 0.62)
      for (const key of KEYS) {
        const off = goal[key] - print.at[key]
        print.speed[key] += (off * stiff - print.speed[key] * drag) * dt
        print.at[key] += print.speed[key] * dt
        if (Math.abs(off) > 0.05 || Math.abs(print.speed[key]) > 1) moving = true
        else {
          print.at[key] = goal[key]
          print.speed[key] = 0
        }
      }
      const lean = Math.max(-9, Math.min(9, print.speed.x * 0.013))
      print.tilt += (lean - print.tilt) * Math.min(1, dt * 16)
    })
    return moving || s.hand !== null
  }

  function run() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.all.forEach((print, i) => {
        print.at = goalOf(i)
        print.tilt = 0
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
      for (let left = time; left > 0; left -= 1 / 120) moving = advance(1 / 120)
      if (!moving) {
        s.leaving = -1
        for (const print of s.all) print.tilt = 0
      }
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function bring(i: number) {
    const s = m.current
    if (i !== s.main) {
      // it sets off to the far side of the one coming up, so they pass by
      const side = Math.sign(slot(s.main, photos.length).x - slot(i, photos.length).x) || 1
      if (!s.hand?.moved) {
        s.all[s.main].speed.x += side * 620
        s.all[i].speed.x -= side * 260
      }
      s.leaving = s.main
      s.main = i
      setMain(i)
      onChange?.(i)
    }
    run()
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the photos once
  }, [])

  const spot = (event: PointerEvent) => {
    const box = root.current!.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, i: number) => {
    const s = m.current
    s.pressed = false
    if (event.button !== 0 || s.hand || i === s.main) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const { x, y } = spot(event)
    s.hand = { i, x0: x, y0: y, x, y, vy: 0, time: event.timeStamp, moved: false }
  }

  const onPointerMove = (event: PointerEvent) => {
    const { hand } = m.current
    if (!hand) return
    const { x, y } = spot(event)
    const dt = Math.max(1, event.timeStamp - hand.time)
    hand.vy += ((y - hand.y) / dt - hand.vy) * 0.5
    hand.x = x
    hand.y = y
    hand.time = event.timeStamp
    if (Math.hypot(x - hand.x0, y - hand.y0) > 6) hand.moved = true
    run()
  }

  const onPointerUp = (event: PointerEvent) => {
    const s = m.current
    const { hand } = s
    if (!hand) return
    const p = wayUp(slot(hand.i, photos.length), hand.x, hand.y)
    const up = event.type !== 'pointercancel' && (!hand.moved || hand.vy < -0.4 || (p > 0.4 && hand.vy < 0.4))
    if (up) bring(hand.i)
    s.pressed = true
    s.hand = null
    run()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (m.current.main + step + photos.length) % photos.length
    bring(next)
    prints.current[next]?.focus({ preventScroll: true })
  }

  return (
    <div
      ref={root}
      className="swap"
      role="group"
      aria-label="Fotos"
      style={{ width: STAGE.w, height: STAGE.h }}
      onKeyDown={onKeyDown}
    >
      {photos.map((photo, i) => {
        const place = slot(i, photos.length)
        return (
          <i
            key={`slot ${photo.title}`}
            style={{ left: place.x - place.w / 2, top: place.y - place.h / 2, width: place.w, height: place.h }}
          />
        )
      })}
      {photos.map((photo, i) => (
        <button
          key={photo.title}
          ref={(el) => {
            prints.current[i] = el
          }}
          type="button"
          data-main={i === main || undefined}
          aria-label={photo.title}
          aria-current={i === main || undefined}
          onPointerDown={(event) => onPointerDown(event, i)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClick={() => {
            // a press was dealt with on the way up; this is the keyboard
            if (m.current.pressed) m.current.pressed = false
            else bring(i)
          }}
        >
          <img src={photo.src} alt="" draggable={false} />
        </button>
      ))}
      <p className="swap-live" aria-live="polite">
        {photos[main].title}, {main + 1} de {photos.length}
      </p>
    </div>
  )
}
