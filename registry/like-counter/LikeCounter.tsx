import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'

/*
 * Like counter: the heart is a vessel. Every press squeezes it, pours in a bit
 * more and leaves it sloshing; the presses add up in a little "+3" that floats
 * above and, when you stop, drops into the number and sends it rolling. Full,
 * the heart beats. Hold it (or press it when full) and it drains, taking back
 * what you gave. Under the pointer it tips a little towards you and the ink
 * sways and creeps up, as if the next pour were already on its way.
 */

const HEART =
  'M10.4 20.2C6.2 16.7 2.4 13.2 2.4 8.9c0-3.1 2.3-5.3 5.1-5.3 1.8 0 3.5 1 4.5 2.5 1-1.5 2.7-2.5 4.5-2.5 2.8 0 5.1 2.2 5.1 5.3 0 4.3-3.8 7.8-8 11.3a2.5 2.5 0 0 1-3.2 0Z'
/* height of one figure of the number */
const ROW = 30
/* a pause this long after the last press, and the streak is counted */
const COUNT_MS = 620
const HOLD_MS = 520
const DROPS = 12

interface LikeCounterProps {
  /** Likes before yours. */
  count?: number
  /** How many one person can give: 1 is a plain like. */
  max?: number
  label?: string
  onChange?: (given: number) => void
}

interface Spring {
  at: number
  speed: number
}
const spring = (at = 0): Spring => ({ at, speed: 0 })

/** Pull a spring towards `goal`; true while it still moves. */
function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number, rest = 0.002) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < rest && Math.abs(s.speed) < rest * 12) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

export function LikeCounter({ count = 1284, max = 5, label = 'Me gusta', onChange }: LikeCounterProps) {
  const id = useId()
  const root = useRef<HTMLButtonElement>(null)
  const heart = useRef<SVGGElement>(null)
  const badge = useRef<HTMLSpanElement>(null)
  const number = useRef<HTMLSpanElement>(null)
  // what is given so far, and what the number already shows of it
  const [given, setGiven] = useState(0)
  const [counted, setCounted] = useState(0)
  const [streak, setStreak] = useState(0)
  const total = count + counted
  const figures = String(total).length

  const m = useRef({
    raf: 0,
    wide: spring(1),
    tall: spring(1),
    turn: spring(),
    level: spring(),
    slosh: spring(),
    ripple: 0,
    time: 0,
    bump: spring(1),
    pop: spring(),
    x: spring(),
    y: spring(-10),
    wheels: [] as Spring[],
    drops: Array.from({ length: DROPS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0 })),
    next: 0,
    pressed: false,
    /** The pointer is over it: it tips, and the ink creeps up a little. */
    near: false,
    /** hidden → up (floating over the heart) → in (falling into the number) */
    badge: 'hidden' as 'hidden' | 'up' | 'in',
  })
  const live = useRef({ given, streak, total, max })
  const count$ = useRef(0)
  const hold = useRef({ timer: 0, done: false })
  const beats = useRef<number[]>([])

  /** Draw everything where the springs are. */
  function paint() {
    const s = m.current
    const g = heart.current
    if (!g) return
    g.style.transform = `rotate(${s.turn.at.toFixed(2)}deg) scale(${s.wide.at.toFixed(4)}, ${s.tall.at.toFixed(4)})`
    // the surface: tilted by the slosh, with ripples running along it
    const surface = 22.6 - s.level.at * 20.4
    const wave = (shift: number) => {
      let d = 'M-2 26'
      for (let x = -2; x <= 26; x += 2) {
        const y = surface + ((x - 12) / 12) * s.slosh.at + Math.sin(x * 0.5 + s.time * 9 + shift) * s.ripple
        d += ` L${x} ${y.toFixed(2)}`
      }
      return `${d} L26 26 Z`
    }
    const [back, front] = g.querySelectorAll('.like-ink')
    back.setAttribute('d', wave(2.4))
    front.setAttribute('d', wave(0))
    const hot = Math.min(1, Math.max(0, s.level.at))
    root.current?.style.setProperty('--hot', `${(hot * 100).toFixed(1)}%`)
    root.current?.style.setProperty('--bump', s.bump.at.toFixed(4))
    const drops = root.current?.querySelectorAll('.like-drop')
    s.drops.forEach((drop, i) => {
      drops?.[i].setAttribute('transform', `translate(${drop.x.toFixed(2)} ${drop.y.toFixed(2)})`)
      drops?.[i].setAttribute('r', Math.max(0, drop.r).toFixed(2))
    })
    if (badge.current) {
      badge.current.style.transform = `translate(${s.x.at.toFixed(1)}px, ${s.y.at.toFixed(1)}px) scale(${Math.max(0, s.pop.at).toFixed(3)})`
      badge.current.style.opacity = Math.min(1, Math.max(0, s.pop.at * 1.6 - 0.2)).toFixed(3)
    }
    number.current?.querySelectorAll<HTMLElement>('.like-wheel').forEach((wheel, i) => {
      const at = s.wheels[i]?.at ?? 0
      wheel.style.transform = `translateY(${(-(((at % 10) + 10) % 10) * ROW).toFixed(2)}px)`
    })
  }

  /** One loop for all of it; it stops when everything rests. */
  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let last = 0
    const tick = (now: number) => {
      const passed = Math.min(0.04, Math.max(0.001, (now - (last || now - 16)) / 1000))
      last = now
      // short steps keep the stiff springs steady on a slow screen
      const steps = Math.ceil(passed / 0.008)
      let moving = false
      for (let i = 0; i < steps; i++) moving = advance(passed / steps, still)
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function advance(dt: number, still: boolean) {
    const s = m.current
    const { given, total, max } = live.current
    const run = (p: Spring, goal: number, stiff: number, drag: number, rest?: number) => {
      if (!still) return pull(p, goal, stiff, drag, dt, rest)
      p.at = goal
      p.speed = 0
      return false
    }
    // pressed, it squashes flat and wide; let go, it springs tall and settles
    let moving = run(s.wide, s.pressed ? 1.14 : 1, 420, 13)
    moving = run(s.tall, s.pressed ? 0.8 : 1, 420, 11) || moving
    moving = run(s.turn, s.near ? -6 : 0, 260, 9, 0.02) || moving
    // the tip is narrow: the first pours rise a little more, so they show
    const hint = s.near && given < max ? 0.3 : 0
    moving = run(s.level, ((given + hint) / max) ** 0.7, 120, 13) || moving
    moving = run(s.slosh, 0, 150, 4.2, 0.02) || moving
    moving = run(s.bump, 1, 380, 12) || moving
    s.time += dt
    s.ripple = still ? 0 : s.ripple * Math.exp(-dt * 1.9)
    if (s.ripple < 0.015) s.ripple = 0
    else moving = true
    for (const drop of s.drops) {
      if (drop.r <= 0) continue
      drop.vy += 190 * dt
      drop.x += drop.vx * dt
      drop.y += drop.vy * dt
      if (drop.vy > 30) drop.r -= dt * 5
      moving = true
    }
    const heading = { hidden: [0, -10, 0], up: [0, -50, 1], in: [count$.current, 0, 0.35] }[s.badge]
    moving = run(s.x, heading[0], 190, s.badge === 'in' ? 22 : 18, 0.3) || moving
    moving = run(s.y, heading[1], 260, s.badge === 'in' ? 24 : 15, 0.3) || moving
    moving = run(s.pop, heading[2], 340, s.badge === 'up' ? 13 : 26) || moving
    if (s.badge === 'in' && Math.abs(s.x.at - heading[0]) < 14) land()
    // every wheel follows its own figure, the fast ones first
    for (let i = 0; i < s.wheels.length; i++) {
      const place = s.wheels.length - 1 - i
      moving = run(s.wheels[i], Math.floor(total / 10 ** place), 150 - place * 18, 15, 0.003) || moving
    }
    return moving
  }

  /** The badge has reached the number: count it. */
  function land() {
    const s = m.current
    s.badge = 'hidden'
    s.bump.speed += live.current.streak < 0 ? -1.2 : 1.9
    s.x.at = 0
    s.x.speed = 0
    s.y.at = -10
    s.pop.at = 0
    setCounted(live.current.given)
    setStreak(0)
  }

  const splash = (n: number, force: number) => {
    const s = m.current
    const top = 20 - s.level.at * 16
    for (let i = 0; i < n; i++) {
      const drop = s.drops[s.next++ % DROPS]
      const side = (i + 0.5) / n - 0.5
      Object.assign(drop, {
        x: 12 + side * 9,
        y: Math.max(4, top),
        vx: side * force * 1.3 + (Math.random() - 0.5) * 12,
        vy: -force * (0.75 + Math.random() * 0.5),
        r: 0.8 + Math.random() * 0.9,
      })
    }
  }

  const give = (next: number) => {
    const s = m.current
    const more = next - given
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    beats.current.forEach((t) => window.clearTimeout(t))
    beats.current = []
    setGiven(next)
    setStreak(next - counted)
    live.current = { ...live.current, given: next, streak: next - counted }
    onChange?.(next)
    if (!still) {
      const side = Math.random() < 0.5 ? -1 : 1
      s.turn.speed += side * (more > 0 ? 190 : 90)
      s.slosh.speed += side * (more > 0 ? 46 : 70)
      s.ripple = Math.min(1.5, s.ripple + 0.9)
      if (more > 0) splash(next === max ? 10 : 3, next === max ? 78 : 56)
      // full: two heartbeats, thump-thump
      if (next === max)
        beats.current = [420, 600, 1180, 1360].map((ms, i) =>
          window.setTimeout(() => {
            const strong = i % 2 ? 0.7 : 1
            s.wide.speed += 4.6 * strong
            s.tall.speed += 4.6 * strong
            s.ripple = Math.min(1.5, s.ripple + 0.35)
            wake()
          }, ms),
        )
    }
    // each press pops the badge again
    s.badge = next === counted ? 'hidden' : 'up'
    if (more > 0) s.pop.speed += 5
    window.clearTimeout(hold.current.timer)
    hold.current.timer = window.setTimeout(() => {
      if (s.badge !== 'up') return
      const from = heart.current!.getBoundingClientRect()
      const to = number.current!.getBoundingClientRect()
      const scale = root.current!.getBoundingClientRect().width / root.current!.offsetWidth || 1
      count$.current = (to.left + to.width / 2 - from.left - from.width / 2) / scale
      if (still) land()
      else s.badge = 'in'
      wake()
    }, COUNT_MS)
    wake()
  }

  /** Over it: it tips and sways; away, it settles back. */
  const lean = (on: boolean) => {
    const s = m.current
    if (s.near === on) return
    s.near = on
    if (on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.slosh.speed -= 22
      s.ripple = Math.min(1.5, s.ripple + 0.4)
    }
    wake()
  }

  const press = (down: boolean) => {
    if (m.current.pressed === down) return
    m.current.pressed = down
    wake()
  }

  const grip = useRef(0)
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return
    press(true)
    hold.current.done = false
    if (given > 0)
      grip.current = window.setTimeout(() => {
        hold.current.done = true
        press(false)
        give(0)
      }, HOLD_MS)
  }
  const letGo = () => {
    window.clearTimeout(grip.current)
    press(false)
  }

  // the wheels start on the number, and gain one when it gets longer
  useEffect(() => {
    const s = m.current
    live.current = { given, streak, total, max }
    while (s.wheels.length < figures) s.wheels.unshift(spring(Math.floor(total / 10 ** s.wheels.length)))
    while (s.wheels.length > figures) s.wheels.shift()
    paint()
    wake()
    // wake and paint read everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given, streak, total, max, figures])

  useEffect(() => {
    const s = m.current
    const held = hold.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      window.clearTimeout(held.timer)
      window.clearTimeout(grip.current)
      beats.current.forEach((t) => window.clearTimeout(t))
    }
  }, [])

  return (
    <button
      ref={root}
      type="button"
      className="like"
      data-given={given > 0 || undefined}
      aria-label={`${label}: ${total.toLocaleString('es-ES')}. Has dado ${given} de ${max}${given > 0 ? '. Mantén pulsado para quitarlo' : ''}`}
      style={{ '--row': `${ROW}px` } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerUp={letGo}
      onPointerEnter={(event) => event.pointerType === 'mouse' && lean(true)}
      onPointerLeave={() => {
        letGo()
        lean(false)
      }}
      onFocus={(event) => event.currentTarget.matches(':focus-visible') && lean(true)}
      onBlur={() => lean(false)}
      onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        // the end of a hold is not a press
        if (hold.current.done) hold.current.done = false
        else give(given >= max ? 0 : given + 1)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Backspace' && event.key !== 'Delete') return
        if (given > 0) give(0)
      }}
    >
      <span className="like-heart" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <clipPath id={id}>
            <path d={HEART} />
          </clipPath>
          <g ref={heart} className="like-body">
            <path className="like-glass" d={HEART} />
            <g clipPath={`url(#${id})`}>
              <path className="like-ink like-back" />
              <path className="like-ink" />
              <ellipse className="like-shine" cx="7.3" cy="7.6" rx="1.9" ry="1.2" transform="rotate(-38 7.3 7.6)" />
            </g>
          </g>
          {Array.from({ length: DROPS }, (_, i) => (
            <circle key={i} className="like-drop" r="0" />
          ))}
        </svg>
        <span ref={badge} className="like-badge">
          {streak < 0 ? `−${-streak}` : `+${streak}`}
        </span>
      </span>
      <span ref={number} className="like-number" aria-hidden="true">
        {Array.from({ length: figures }, (_, i) => {
          const place = figures - 1 - i
          return (
            <span key={place} className="like-place">
              <span className="like-figure">
                <span className="like-wheel">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => (
                    <span key={k}>{n}</span>
                  ))}
                </span>
              </span>
              {place > 0 && place % 3 === 0 && <span>.</span>}
            </span>
          )
        })}
      </span>
    </button>
  )
}
