import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import { crumple, sheetOf } from './paper'
import { type Press, pressOf } from './press'

/*
 * Crumple delete: getting rid of a note. The sheet is squeezed three times
 * into a ball of paper, hops and drops into the bin, which gulps and claps its
 * lid. Drag it there yourself and it crumples on the way. Undo it and the ball
 * jumps back out and opens, but paper remembers: it stays creased.
 */

const W = 300
const H = 344
const ROOM = 40
const NOTE_W = 192
const NOTE_H = 208
const HOME = { x: W / 2, y: 112 }
/* the mouth of the bin */
const MOUTH = { x: W / 2, y: 274 }
const FALL = 1700
const SHEET = sheetOf(NOTE_W, NOTE_H, 13, 14)
/* when each squeeze comes, in seconds, and how far it gets */
const SQUEEZES = [
  [0, 0.34],
  [0.17, 0.68],
  [0.34, 1],
] as const

interface CrumpleDeleteProps {
  title?: string
  text?: string
  /** The small print at the bottom. */
  date?: string
  /** How many times faster or slower it goes. */
  speed?: number
  onDelete?: () => void
  onUndo?: () => void
}

type Phase = 'rest' | 'held' | 'crush' | 'toss' | 'gone' | 'back'

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Pull a spring towards `goal`; true while it still moves. */
function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.002) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < rest && Math.abs(s.speed) < rest * 10) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

const face = () => getComputedStyle(document.documentElement).getPropertyValue('--cv-font') || 'sans-serif'

/** The note as printed: white paper with its words, whatever the theme. */
function pageOf(title: string, text: string, date: string) {
  const zoom = 3
  const page = document.createElement('canvas')
  page.width = NOTE_W * zoom
  page.height = NOTE_H * zoom
  const ctx = page.getContext('2d')
  if (!ctx) return page
  const font = face()
  ctx.scale(zoom, zoom)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(0.5, 0.5, NOTE_W - 1, NOTE_H - 1, 20)
  ctx.fill()
  const write = (words: string, y: number, line: number) => {
    let row = ''
    for (const word of words.split(' ')) {
      const next = row ? `${row} ${word}` : word
      if (row && ctx.measureText(next).width > NOTE_W - 44) {
        ctx.fillText(row, 22, y)
        y += line
        row = word
      } else row = next
    }
    ctx.fillText(row, 22, y)
    return y + line
  }
  ctx.fillStyle = '#17181a'
  ctx.letterSpacing = '-0.4px'
  ctx.font = `600 19px ${font}`
  const y = write(title, 40, 23)
  ctx.fillStyle = '#5c5b56'
  ctx.letterSpacing = '-0.1px'
  ctx.font = `400 14.5px ${font}`
  write(text, y + 5, 21)
  ctx.fillStyle = '#85847e'
  ctx.font = `400 13px ${font}`
  ctx.fillText(date, 22, NOTE_H - 22)
  return page
}

export function CrumpleDelete({
  title = 'Idea brillante',
  text = 'Un tostador que te manda un correo cuando el pan está listo.',
  date = 'Martes, 3:42',
  speed = 1,
  onDelete,
  onUndo,
}: CrumpleDeleteProps) {
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const bin = useRef<HTMLButtonElement>(null)
  const undo = useRef<HTMLButtonElement>(null)
  const press = useRef<Press | null>(null)
  const set = useRef({ speed, onDelete, onUndo })

  const m = useRef({
    raf: 0,
    phase: 'rest' as Phase,
    time: 0,
    squeezed: 0,
    x: spring(HOME.x),
    y: spring(HOME.y),
    crush: spring(),
    /** Turned in the page, and rolled towards us. */
    turn: spring(),
    roll: spring(),
    worn: 0,
    lid: spring(),
    /** The bin: squashed when it swallows. */
    gulp: spring(),
    held: null as null | { x: number; y: number; dx: number; dy: number },
    points: new Float32Array(SHEET.crease.length * 3),
  })

  function paint() {
    const s = m.current
    const box = root.current
    if (!box) return
    box.style.setProperty('--lid', s.lid.at.toFixed(4))
    box.style.setProperty('--wide', (1 + s.gulp.at * 0.5).toFixed(4))
    box.style.setProperty('--tall', (1 - s.gulp.at).toFixed(4))
    if (s.phase === 'gone') {
      press.current?.draw(null)
      return
    }
    const { points } = s
    crumple(SHEET, clamp(s.crush.at, 0, 1.04), s.worn, points)
    const [cz, sz] = [Math.cos(s.turn.at), Math.sin(s.turn.at)]
    const [cx, sx] = [Math.cos(s.roll.at), Math.sin(s.roll.at)]
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = [points[i], points[i + 1], points[i + 2]]
      const tilted = y * cx - z * sx
      points[i] = x * cz - tilted * sz + s.x.at + ROOM
      points[i + 1] = x * sz + tilted * cz + s.y.at + ROOM
      points[i + 2] = y * sx + z * cx
    }
    press.current?.draw(points)
  }

  /** Throw the ball so it comes down at a given spot. */
  function toss(to: { x: number; y: number }, over: number) {
    const s = m.current
    const top = Math.min(s.y.at, to.y) - over
    const up = Math.sqrt(2 * FALL * Math.max(1, s.y.at - top))
    const down = Math.sqrt((2 * Math.max(1, to.y - top)) / FALL)
    s.y.speed = -up
    s.x.speed = (to.x - s.x.at) / (up / FALL + down)
  }

  function advance(dt: number) {
    const s = m.current
    s.time += dt
    const open = s.phase === 'toss' || (s.phase === 'back' && s.y.at > MOUTH.y - 90)
    const { held } = s
    const near = held
      ? clamp(1.25 - Math.hypot(s.x.at - MOUTH.x, s.y.at - MOUTH.y + 16) / 116)
      : s.phase === 'crush'
        ? 0.12
        : 0
    let moving = pull(s.lid, open ? 1 : near * 0.8, open ? 520 : 460, open ? 24 : 17, dt)
    moving = pull(s.gulp, 0, 400, 13, dt) || moving

    if (s.phase === 'held' && held) {
      const before = s.x.at
      pull(s.x, HOME.x + held.dx, 520, 34, dt)
      pull(s.y, HOME.y + held.dy, 520, 34, dt)
      pull(s.crush, 0.13 + near * 0.87, 260, 20, dt)
      pull(s.turn, clamp((s.x.at - before) / dt / 2600, -0.4, 0.4), 120, 12, dt)
      pull(s.roll, 0, 120, 14, dt)
      return true
    }
    if (s.phase === 'rest') {
      moving = pull(s.x, HOME.x, 190, 17, dt, 0.05) || moving
      moving = pull(s.y, HOME.y, 190, 17, dt, 0.05) || moving
      // it opens in two breaths: a burst, then the last folds give way
      moving = pull(s.crush, 0, s.crush.at > 0.35 ? 150 : 60, s.crush.at > 0.35 ? 13 : 12, dt) || moving
      moving = pull(s.turn, 0, 130, 14, dt) || moving
      moving = pull(s.roll, 0, 110, 15, dt) || moving
      return moving
    }
    if (s.phase === 'crush') {
      const next = SQUEEZES[s.squeezed]
      if (next && s.time >= next[0]) {
        s.squeezed++
        // every squeeze twists it a little, one way and then the other
        const side = s.squeezed % 2 ? 1 : -1
        s.turn.speed += side * 4.4
        s.roll.speed += side * 3
        s.y.speed -= 60
      }
      const goal = SQUEEZES[Math.max(0, s.squeezed - 1)][1]
      pull(s.crush, goal, 560, 26, dt)
      pull(s.turn, 0, 170, 12, dt)
      pull(s.roll, 0, 170, 12, dt)
      pull(s.x, HOME.x, 260, 18, dt)
      pull(s.y, HOME.y, 260, 18, dt)
      if (s.time > 0.56) throwIt()
      return true
    }
    if (s.phase === 'toss') {
      pull(s.crush, 1, 560, 26, dt)
      s.y.speed += FALL * dt
      s.y.at += s.y.speed * dt
      s.x.at += s.x.speed * dt
      s.turn.at += s.turn.speed * dt
      s.roll.at += s.roll.speed * dt
      if (s.y.speed > 0 && s.y.at > MOUTH.y + 34) {
        s.phase = 'gone'
        s.gulp.speed = 6.5
        s.crush = spring(1)
        setGone(true)
        set.current.onDelete?.()
        // the bin is off now: the keyboard goes on to undo
        if (document.activeElement === bin.current) requestAnimationFrame(() => undo.current?.focus())
      }
      return true
    }
    if (s.phase === 'back') {
      s.y.speed += FALL * dt
      s.y.at += s.y.speed * dt
      s.x.at += s.x.speed * dt
      s.turn.at += s.turn.speed * dt
      s.roll.at += s.roll.speed * dt
      // at the top of its jump it bursts open
      if (s.y.speed > -120) {
        s.phase = 'rest'
        s.worn = Math.min(1, s.worn + 0.8)
        const whole = Math.PI * 2
        s.turn.at -= Math.round(s.turn.at / whole) * whole
        s.roll.at -= Math.round(s.roll.at / whole) * whole
      }
      return true
    }
    return moving
  }

  function throwIt() {
    const s = m.current
    s.phase = 'toss'
    s.turn.speed = 5
    s.roll.speed = -9
    toss({ x: MOUTH.x, y: MOUTH.y }, 54)
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    let before = 0
    const tick = (now: number) => {
      const passed = clamp((now - (before || now - 16)) / 1000, 0.001, 0.034) * set.current.speed
      before = now
      const turns = Math.ceil(passed / 0.006)
      let moving = false
      for (let i = 0; i < turns; i++) moving = advance(passed / turns)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function remove() {
    const s = m.current
    if (s.phase !== 'rest') return
    if (still()) {
      s.phase = 'gone'
      setGone(true)
      onDelete?.()
      paint()
      requestAnimationFrame(() => undo.current?.focus())
      return
    }
    s.phase = 'crush'
    s.time = 0
    s.squeezed = 0
    wake()
  }

  function restore() {
    const s = m.current
    if (s.phase !== 'gone') return
    setGone(false)
    onUndo?.()
    if (document.activeElement === undo.current) requestAnimationFrame(() => bin.current?.focus())
    s.x = spring(MOUTH.x)
    s.turn = { at: 0, speed: -6 }
    s.roll = { at: 0, speed: 10 }
    if (still()) {
      s.phase = 'rest'
      s.x = spring(HOME.x)
      s.y = spring(HOME.y)
      s.crush = spring()
      s.turn = spring()
      s.roll = spring()
      paint()
      return
    }
    s.phase = 'back'
    s.crush = spring(1)
    s.y = { at: MOUTH.y + 34, speed: 0 }
    s.gulp.speed = -5.5
    s.lid.speed = 14
    toss({ x: HOME.x, y: HOME.y }, 14)
    wake()
  }

  useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = (W + ROOM * 2) * dpr
    el.height = (H + ROOM * 2) * dpr
    press.current = pressOf(el, SHEET, W + ROOM * 2, H + ROOM * 2)
    return () => {
      press.current?.free()
      press.current = null
    }
  }, [])

  useLayoutEffect(() => {
    set.current = { speed, onDelete, onUndo }
  }, [speed, onDelete, onUndo])

  useEffect(() => {
    let left = false
    const print = () => {
      if (left) return
      press.current?.print(pageOf(title, text, date))
      paint()
    }
    print()
    // again once the typeface is there: a canvas does not wait for it
    void Promise.all(['400', '600'].map((weight) => document.fonts.load(`${weight} 16px ${face()}`))).then(print)
    return () => {
      left = true
    }
  }, [title, text, date])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  function grab(event: PointerEvent<HTMLDivElement>) {
    const s = m.current
    if (event.button !== 0 || s.phase !== 'rest' || still()) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    s.held = { x: event.clientX, y: event.clientY, dx: 0, dy: 0 }
    s.phase = 'held'
    wake()
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const { held } = m.current
    if (!held) return
    held.dx = clamp(event.clientX - held.x, -70, 70)
    held.dy = clamp(event.clientY - held.y, -30, 150)
  }

  function drop(away: boolean) {
    const s = m.current
    if (!s.held) return
    s.held = null
    if (away && s.crush.at > 0.55) throwIt()
    else {
      s.phase = 'rest'
      // even a squeeze leaves its mark
      s.worn = Math.min(1, s.worn + s.crush.at * 0.5)
    }
    wake()
  }

  return (
    <div ref={root} className="bin" style={{ width: W, height: H }} data-gone={gone || undefined}>
      <div className="bin-undo" inert={!gone}>
        <p>Nota borrada</p>
        <button ref={undo} type="button" onClick={restore}>
          <Undo2 strokeWidth={2.4} aria-hidden="true" /> Deshacer
        </button>
      </div>
      <button
        ref={bin}
        type="button"
        className="bin-can"
        aria-label={`Borrar «${title}»`}
        disabled={gone}
        onClick={remove}
      >
        <svg className="bin-back" width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
          <ellipse cx="46" cy="26.5" rx="35" ry="5.5" />
        </svg>
      </button>
      <canvas ref={canvas} style={{ inset: -ROOM, width: W + ROOM * 2, height: H + ROOM * 2 }} aria-hidden="true" />
      <svg className="bin-front" width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
        <path
          className="bin-body"
          d="M10 26 A36 5.5 0 0 0 82 26 L76.6 76.5 A12 12 0 0 1 64.7 87 H27.3 A12 12 0 0 1 15.4 76.5Z"
        />
        <path className="bin-ribs" d="M33.5 47 L35.5 73 M46 48 V73 M58.5 47 L56.5 73" />
        <g className="bin-lid">
          <path className="bin-knob" d="M37 18 V15 A5 5 0 0 1 42 10 H50 A5 5 0 0 1 55 15 V18" />
          <rect x="4" y="17" width="84" height="15" rx="7.5" />
        </g>
      </svg>
      <div
        className="bin-note"
        style={{ left: HOME.x - NOTE_W / 2, top: HOME.y - NOTE_H / 2, width: NOTE_W, height: NOTE_H }}
        inert={gone}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={() => drop(true)}
        onPointerCancel={() => drop(false)}
      >
        {/* the words on the canvas, for who cannot see it */}
        <div className="bin-sr">
          <strong>{title}</strong> {text} {date}
        </div>
      </div>
      <span className="bin-sr" aria-live="polite">
        {gone ? 'Nota borrada' : ''}
      </span>
    </div>
  )
}
