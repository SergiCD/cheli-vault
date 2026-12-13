import { type CSSProperties, type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { flow, heightAt, isCalm, plough, resample, splash, STEP, still } from './wave'

/*
 * Wave slider: the value is a little boat on a row of bars that behave like
 * water. Drag it and it pushes a wave ahead and leaves a dip behind; the waves
 * run to the ends, come back and rock the boat as they pass under it. Press
 * anywhere and it sails there.
 */

const W = 300
const H = 150
/** Where the water lies when it is calm, from the top. */
const LEVEL = 84
/** The most a wave climbs or sinks on screen, in pixels. */
const SWELL = 42
/** How close the boat's middle gets to the ends. */
const SHORE = 24

interface WaveSliderProps {
  label?: string
  /** Where it starts, 0 to 100. */
  start?: number
  bars?: number
  /** How much water the boat moves, 0 to 100. */
  wake?: number
  /** Called with the value, 0 to 100, each time it changes. */
  onChange?: (value: number) => void
}

const hold = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n))
/** Tall waves are eased under the limit instead of cut. */
const tame = (height: number) => SWELL * Math.tanh(height / SWELL)

export function WaveSlider({ label = 'Volumen', start = 40, bars = 32, wake = 50, onChange }: WaveSliderProps) {
  const [value, setValue] = useState(() => Math.round(hold(start, 0, 100)))
  const row = useRef<(HTMLSpanElement | null)[]>([])
  const boat = useRef<HTMLSpanElement>(null)
  const set = useRef({ wake })
  const m = useRef({
    raf: 0,
    last: 0,
    water: still(bars),
    /** The boat, 0 to 1 along the row, and where it is heading. */
    at: value / 100,
    speed: 0,
    goal: value / 100,
    tilt: 0,
    held: false,
  })

  function paint() {
    const s = m.current
    const { water } = s
    const last = water.up.length - 1
    row.current.forEach((el, i) => {
      if (!el || i > last) return
      el.style.clipPath = `inset(${(LEVEL - tame(water.up[i])).toFixed(2)}px 0 0 round 99px)`
      // a bar is in once the boat is over its middle
      el.toggleAttribute('data-in', (i + 0.5) / (last + 1) <= s.at)
    })
    if (!boat.current) return
    const x = hold(s.at * W, SHORE, W - SHORE)
    const under = x / W
    // it is long, so it floats on the water at both ends of the hull
    const [bow, stern] = [tame(heightAt(water, under + 0.06)), tame(heightAt(water, under - 0.06))]
    s.tilt = hold(((stern - bow) / (W * 0.12)) * 46, -24, 24)
    boat.current.style.transform = `translate(${x.toFixed(2)}px, ${(LEVEL - (bow + stern) / 2).toFixed(2)}px) rotate(${s.tilt.toFixed(2)}deg)`
  }

  function advance(dt: number) {
    const s = m.current
    const [stiff, drag] = s.held ? [420, 38] : [120, 21]
    s.speed += ((s.goal - s.at) * stiff - s.speed * drag) * dt
    s.at += s.speed * dt
    const push = set.current.wake / 100
    plough(s.water, s.at, s.speed * push * 19000, dt)
    flow(s.water, dt, 1.3)
    if (s.held || Math.abs(s.goal - s.at) > 0.0005 || Math.abs(s.speed) > 0.004) return true
    s.at = s.goal
    s.speed = 0
    return !isCalm(s.water)
  }

  function wakeUp() {
    const s = m.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.water = still(s.water.up.length)
      s.at = s.goal
      s.speed = 0
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      let time = s.last ? Math.min(0.05, (now - s.last) / 1000) : STEP
      s.last = now
      let moving = true
      while (time > 0) {
        moving = advance(STEP)
        time -= STEP
      }
      if (!moving) s.water = still(s.water.up.length)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function go(to: number) {
    const s = m.current
    const next = Math.round(hold(to, 0, 1) * 100)
    // in the hand it goes everywhere; let go, it rests on a whole number
    s.goal = s.held ? hold(to, 0, 1) : next / 100
    if (next !== value) {
      setValue(next)
      onChange?.(next)
    }
    wakeUp()
  }

  useLayoutEffect(() => {
    set.current = { wake }
  }, [wake])

  useLayoutEffect(() => {
    const s = m.current
    if (s.water.up.length !== bars) s.water = resample(s.water, bars)
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [bars])

  const placeOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (event.clientX - box.left) / box.width
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (event.button !== 0 || s.held) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    s.held = true
    // the weight of a finger on the deck
    splash(s.water, s.at, set.current.wake * 7)
    go(placeOf(event))
  }

  const letGo = () => {
    const s = m.current
    if (!s.held) return
    s.held = false
    splash(s.water, s.at, set.current.wake * -7)
    go(s.goal)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const to = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      PageUp: value + 10,
      PageDown: value - 10,
      Home: 0,
      End: 100,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    go(to / 100)
  }

  return (
    <div
      className="wave"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      style={{ width: W, height: H }}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => {
        if (m.current.held) go(placeOf(event))
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onKeyDown={onKeyDown}
    >
      <span className="wave-row" style={{ '--bars': bars } as CSSProperties} aria-hidden="true">
        {Array.from({ length: bars }, (_, i) => (
          <span
            key={i}
            ref={(el) => {
              row.current[i] = el
            }}
          />
        ))}
      </span>
      <span ref={boat} className="wave-boat" aria-hidden="true">
        <span>{value}</span>
      </span>
    </div>
  )
}
