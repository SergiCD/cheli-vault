import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Hand, Mic, MicOff, Phone } from 'lucide-react'
import { bubble, DOOR, gather, jostle, loudest, places, SIZE } from './bubbles'

/** How far the others lean apart before you join, from 0 (not at all) to 1 (your seat). */
const PEEK = 0.3

/*
 * Join call: the people in the call sit in a row, and whoever talks swells with
 * their voice, nudging the ones beside them. Press the button and you come out
 * of it into the middle: the others move over, and the button itself becomes
 * the one to hang up.
 */

export interface Caller {
  name: string
  photo: string
}

interface JoinCallProps {
  title?: string
  people: readonly Caller[]
  me: Caller
  /** How loud someone is, 0 to 1, at a moment in seconds. You are the last one. */
  voice?: (person: number, seconds: number) => number
  /** How much they swell when they talk, 0 to 100. */
  swell?: number
  onJoin?: () => void
  onLeave?: () => void
}

export function JoinCall({
  title = 'Revisión de diseño',
  people,
  me,
  voice,
  swell = 50,
  onJoin,
  onLeave,
}: JoinCallProps) {
  const [joined, setJoined] = useState(false)
  const [muted, setMuted] = useState(false)
  const [raised, setRaised] = useState(false)
  const [talking, setTalking] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const faces = useRef<(HTMLLIElement | null)[]>([])
  const set = useRef({ voice, swell, muted: false })
  const m = useRef({
    raf: 0,
    last: 0,
    time: 0,
    all: gather(people.length),
    levels: people.map(() => 0),
    joined: false,
    hand: null as null | { i: number; x: number; y: number },
    /** Seconds since anyone said anything, so the line does not blink between words. */
    hush: 0,
    still: false,
    seen: true,
  })

  function paint() {
    const s = m.current
    faces.current.forEach((el, i) => {
      if (!el) return
      const b = s.all[i]
      el.style.visibility = b && b.r > 1 ? 'visible' : 'hidden'
      if (!b) return
      el.style.transform = `translate(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px) scale(${(b.r / SIZE).toFixed(4)})`
      el.style.setProperty('--loud', (s.levels[i] ?? 0).toFixed(3))
    })
  }

  function advance(dt: number) {
    const s = m.current
    const mine = people.length
    s.time += dt
    s.all.forEach((b, i) => {
      const quiet = i === mine && (set.current.muted || !s.joined)
      const loud = quiet ? 0 : (set.current.voice?.(i, s.time) ?? 0)
      s.levels[i] = (s.levels[i] ?? 0) + (loud - (s.levels[i] ?? 0)) * Math.min(1, dt * 18)
      if (i !== mine || s.joined) b.size = SIZE * (1 + (s.still ? 0 : s.levels[i] * set.current.swell * 0.005))
      if (s.hand?.i === i) {
        b.vx += ((s.hand.x - b.x) * 900 - b.vx * 50) * dt
        b.vy += ((s.hand.y - b.y) * 900 - b.vy * 50) * dt
      }
      // through the door, it joins the others once it is in the room
      if (i === mine && s.joined && b.free && b.y < DOOR.y - 66) b.free = false
    })
    jostle(s.all, dt)
    const out = s.all[mine]
    if (out && !s.joined && out.r < 1.5) s.all.length = mine
  }

  function run() {
    const s = m.current
    if (s.raf || !s.seen) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      for (let left = time; left > 0; left -= 1 / 120) advance(1 / 120)
      paint()
      const who = loudest(s.levels)
      s.hush = who < 0 ? s.hush + time : 0
      if (who >= 0 || s.hush > 0.7) setTalking(who)
      s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Without movement: everyone is already where they end up. */
  const settle = () => {
    const s = m.current
    if (s.still) for (let i = 0; i < 900; i++) advance(1 / 120)
  }

  /** Everyone to their chair: the others make room or close the gap. */
  function seat(joined: boolean) {
    const s = m.current
    const chairs = places(people.length, joined)
    s.all.forEach((b, i) => {
      if (i < people.length) b.home = chairs.others[i]
    })
    return chairs.you
  }

  /** About to join: the others lean apart a little, where you will sit. */
  function peek(on: boolean) {
    const s = m.current
    if (s.joined) return
    const from = places(people.length, false).others
    const to = places(people.length, true).others
    s.all.forEach((b, i) => {
      if (i >= people.length) return
      const k = on ? PEEK : 0
      b.home = { x: from[i].x + (to[i].x - from[i].x) * k, y: from[i].y }
    })
    settle()
  }

  function join() {
    const s = m.current
    const you = s.all[people.length] ?? bubble(DOOR.x, DOOR.y, 8)
    you.free = true
    you.home = seat(true)
    you.vy = -820
    s.all[people.length] = you
    s.joined = true
    setJoined(true)
    onJoin?.()
    settle()
  }

  function leave() {
    const s = m.current
    const you = s.all[people.length]
    if (you) {
      you.free = true
      you.home = seat(false)
      you.size = 0
    }
    s.joined = false
    setJoined(false)
    setMuted(false)
    setRaised(false)
    set.current.muted = false
    onLeave?.()
    settle()
  }

  useLayoutEffect(() => {
    set.current = { voice, swell, muted }
  }, [voice, swell, muted])

  useEffect(() => {
    const s = m.current
    s.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    paint()
    // nobody talks to an empty room: it rests while it is off screen
    const eye = new IntersectionObserver(([entry]) => {
      s.seen = entry.isIntersecting
      if (s.seen) run()
      else {
        cancelAnimationFrame(s.raf)
        s.raf = 0
      }
    })
    eye.observe(root.current!)
    return () => {
      eye.disconnect()
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one loop for its whole life
  }, [])

  const spot = (event: PointerEvent) => {
    const box = root.current!.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const all = [...people, me]
  const count = people.length + +joined
  return (
    <div ref={root} className="call" data-in={joined || undefined}>
      <p className="call-head">
        <strong>{title}</strong>
        <span key={talking < 0 ? 'count' : talking}>
          {talking < 0
            ? `${count} ${count === 1 ? 'persona' : 'personas'} dentro`
            : talking === people.length
              ? 'Estás hablando'
              : `Habla ${all[talking].name}`}
        </span>
      </p>
      <ul aria-label="En la llamada">
        {all.map((person, i) => (
          <li
            key={person.name}
            ref={(el) => {
              faces.current[i] = el
            }}
            data-talking={i === talking || undefined}
            aria-hidden={i === people.length && !joined}
            onPointerDown={(event) => {
              if (event.button !== 0) return
              try {
                event.currentTarget.setPointerCapture(event.pointerId)
              } catch {
                // scripted pointers (the demo) have nothing to capture
              }
              m.current.hand = { i, ...spot(event) }
            }}
            onPointerMove={(event) => {
              const { hand } = m.current
              if (hand) Object.assign(hand, spot(event))
            }}
            onPointerUp={() => {
              m.current.hand = null
            }}
            onPointerCancel={() => {
              m.current.hand = null
            }}
          >
            <img src={person.photo} alt="" draggable={false} />
            <span aria-hidden="true">{person.name[0]}</span>
            <span className="call-name">{i === people.length ? 'Tú' : person.name}</span>
            {i === people.length && (
              <i data-on={muted || raised || undefined} aria-hidden="true">
                {muted && !raised ? <MicOff size={14} strokeWidth={2.4} /> : <Hand size={14} strokeWidth={2.4} />}
              </i>
            )}
          </li>
        ))}
      </ul>
      <div className="call-bar">
        <button
          type="button"
          className="call-side"
          aria-label="Silenciar"
          aria-pressed={muted}
          inert={!joined}
          onClick={() => setMuted(!muted)}
        >
          {muted ? <MicOff size={21} /> : <Mic size={21} />}
        </button>
        <button
          type="button"
          className="call-side"
          aria-label="Levantar la mano"
          aria-pressed={raised}
          inert={!joined}
          onClick={() => {
            const you = m.current.all[people.length]
            // up you go, above the rest
            if (you) {
              const chair = places(people.length, true).you
              you.home = raised ? chair : { x: chair.x, y: chair.y - 46 }
              you.vy -= raised ? 0 : 300
            }
            setRaised(!raised)
          }}
        >
          <Hand size={21} />
        </button>
        <button
          type="button"
          className="call-main"
          aria-label={joined ? 'Salir' : 'Unirse'}
          onClick={joined ? leave : join}
          onPointerEnter={(event) => event.pointerType !== 'touch' && peek(true)}
          onPointerLeave={() => peek(false)}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && peek(true)}
          onBlur={() => peek(false)}
        >
          <Phone size={21} fill="currentColor" strokeWidth={0} />
          <span>Unirse</span>
        </button>
      </div>
    </div>
  )
}
