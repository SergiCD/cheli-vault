import { type CSSProperties, type DragEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'

/*
 * File upload: a folder that swallows what you give it. It lifts its flap as a
 * file comes near, the paper hops over the edge and slides in, and the folder
 * takes the gulp with a squash. The flap fills while it uploads, then a tick
 * draws itself. Emptying it throws the papers back out. Files can be dropped
 * from the computer, picked by pressing the folder, or, with `samples`, taken
 * from the little prints underneath.
 */

const W = 300
const H = 320
/* the folder's middle, its mouth, and how far papers stick out of it */
const MOUTH = { x: 150, y: 70 }
const INSIDE = 88
const DESK = 274

export interface SampleFile {
  name: string
  /** In bytes. */
  size: number
  src?: string
}

interface FileUploadProps {
  label?: string
  /** Prints to drag in, to try it without a file of your own. */
  samples?: readonly SampleFile[]
  /** Send one file; report how far it is, 0 to 1. Without it, it pretends. */
  upload?: (file: File, progress: (part: number) => void) => Promise<void>
  /** Seconds a pretend upload takes. */
  seconds?: number
  onFiles?: (files: File[]) => void
}

/** desk → held (in your hand) → over (above the mouth) → in → out (gone) */
type Place = 'desk' | 'held' | 'over' | 'in' | 'out'

interface Paper extends SampleFile {
  id: number
  file?: File
  sample: boolean
}

interface Spring {
  at: number
  speed: number
}

interface Body {
  x: Spring
  y: Spring
  turn: Spring
  size: Spring
  place: Place
  home: { x: number; turn: number }
  /** Order inside the folder. */
  slot: number
  /** How much of it is uploaded. */
  part: number
}

const spring = (at = 0): Spring => ({ at, speed: 0 })
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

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

const weight = (bytes: number) =>
  bytes < 1e6
    ? `${Math.max(1, Math.round(bytes / 1e3))} KB`
    : `${(bytes / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`

/** A fan of papers: where the one in `slot` leans. */
const fan = (slot: number) => ({
  x: [0, -36, 37, -17, 19][slot % 5],
  turn: [2, -8, 9, -4, 5][slot % 5],
  y: [0, 5, 4, -4, -3][slot % 5],
})

let ids = 0

export function FileUpload({
  label = 'Suelta tus archivos',
  samples = [],
  upload,
  seconds = 1.6,
  onFiles,
}: FileUploadProps) {
  const root = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const items = useRef(new Map<number, HTMLElement>())
  const bodies = useRef(new Map<number, Body>())
  const [papers, setPapers] = useState<Paper[]>(() => samples.map((sample) => ({ ...sample, id: ++ids, sample: true })))
  const [state, setState] = useState<{ phase: 'empty' | 'loading' | 'done'; inside: number[] }>({
    phase: 'empty',
    inside: [],
  })
  const [percent, setPercent] = useState(0)

  const m = useRef({
    raf: 0,
    open: spring(),
    wide: spring(1),
    tall: spring(1),
    full: spring(),
    shown: spring(),
    /** A file from the computer is over the frame, at this point. */
    guest: null as { x: number; y: number } | null,
    hover: false,
    emptying: false,
  })
  const hand = useRef<{
    id: number
    pointer: number
    dx: number
    dy: number
    x: number
    y: number
    moved: number
  } | null>(null)
  const timers = useRef(new Set<number>())
  const later = (ms: number, run: () => void) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      run()
    }, ms)
    timers.current.add(timer)
  }

  const bodyOf = (paper: Paper, index: number): Body => {
    const known = bodies.current.get(paper.id)
    if (known) return known
    const spread = papers.length > 1 ? (index / (papers.length - 1) - 0.5) * 2 : 0
    const home = { x: W / 2 + spread * 84, turn: spread * 7 + (index % 2 ? -3 : 2) }
    const body: Body = {
      x: spring(home.x),
      y: spring(DESK),
      turn: spring(home.turn),
      size: spring(1),
      place: 'desk',
      home,
      slot: 0,
      part: 0,
    }
    bodies.current.set(paper.id, body)
    return body
  }

  /** Files being uploaded right now, and how far along they are together. */
  const batch = useRef<number[]>([])
  const progress = () => {
    const all = batch.current.map((id) => bodies.current.get(id)?.part ?? 1)
    return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0
  }

  function paint() {
    const s = m.current
    const style = root.current?.style
    style?.setProperty('--open', s.open.at.toFixed(4))
    style?.setProperty('--wide', s.wide.at.toFixed(4))
    style?.setProperty('--tall', s.tall.at.toFixed(4))
    style?.setProperty('--full', s.full.at.toFixed(4))
    style?.setProperty('--p', clamp(s.shown.at).toFixed(4))
    bodies.current.forEach((body, id) => {
      const el = items.current.get(id)
      if (!el) return
      // inside, the paper moves with the folder around it
      const inside = body.place === 'in'
      const y = inside ? 172 + (body.y.at - 172) * s.tall.at : body.y.at
      const x = inside ? MOUTH.x + (body.x.at - MOUTH.x) * s.wide.at : body.x.at
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${body.turn.at.toFixed(2)}deg) scale(${Math.max(0, body.size.at).toFixed(4)})`
      el.dataset.place = body.place
    })
  }

  function wake() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let last = 0
    const tick = (now: number) => {
      const passed = Math.min(0.04, Math.max(0.001, (now - (last || now - 16)) / 1000))
      last = now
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
    const run = (p: Spring, goal: number, stiff: number, drag: number, rest?: number) => {
      if (!still) return pull(p, goal, stiff, drag, dt, rest)
      p.at = goal
      p.speed = 0
      return false
    }
    // the flap lifts for whatever is closest to the mouth
    const near = (x: number, y: number) => clamp(1.35 - Math.hypot(x - MOUTH.x, (y - 110) * 0.9) / 150)
    let lift = s.hover ? 0.16 : 0
    if (s.guest) lift = Math.max(lift, 0.35, near(s.guest.x, s.guest.y))
    if (s.emptying) lift = 1
    let moving = false
    bodies.current.forEach((body, id) => {
      const grab = hand.current
      let [x, y, turn, size] = [body.home.x, DESK, body.home.turn, 1]
      let [stiff, drag] = [170, 15]
      if (body.place === 'held' && grab?.id === id) {
        ;[x, y] = [grab.x - grab.dx, grab.y - grab.dy]
        // it trails from the fingers: leans into the way it moves
        turn = clamp(body.x.speed * 0.022, -18, 18)
        size = 1.1 - near(x, y) * 0.16
        ;[stiff, drag] = [520, 34]
        lift = Math.max(lift, near(x, y))
      } else if (body.place === 'over') {
        ;[x, y, turn, size] = [MOUTH.x + fan(body.slot).x * 0.4, 14, 0, 0.94]
        ;[stiff, drag] = [230, 21]
        lift = 1
        // above the edge: in it goes, behind the flap
        if (body.y.at < 30 && Math.abs(body.x.at - x) < 26) {
          body.place = 'in'
          body.y.speed = 320
        }
      } else if (body.place === 'in') {
        const lean = fan(body.slot)
        ;[x, y, turn, size] = [MOUTH.x + lean.x, INSIDE + lean.y, lean.turn, 0.94]
        ;[stiff, drag] = [240, 17]
      } else if (body.place === 'out') {
        ;[x, y, turn, size] = [body.home.x, -60, body.home.turn * 3, 0]
      }
      const a = run(body.x, x, stiff, drag, 0.06)
      const b = run(body.y, y, stiff, drag, 0.06)
      const c = run(body.turn, turn, 190, 12, 0.05)
      const d = run(body.size, size, 300, 18)
      moving = a || b || c || d || moving
    })
    moving = run(s.open, lift, 210, 15) || moving
    moving = run(s.wide, 1, 340, 12) || moving
    moving = run(s.tall, 1, 340, 11) || moving
    const inside = [...bodies.current.values()].filter((b) => b.place === 'in').length
    moving = run(s.full, Math.min(1, inside / 3), 160, 12) || moving
    moving = run(s.shown, progress(), 90, 17) || moving
    return moving
  }

  /** Send a paper over the edge and into the folder. */
  const swallow = (paper: Paper, wait = 0) => {
    later(wait, () => {
      const body = bodies.current.get(paper.id)
      if (!body || body.place === 'in' || body.place === 'over') return
      body.slot = [...bodies.current.values()].filter((b) => b.place === 'in' || b.place === 'over').length
      body.part = 0
      body.place = 'over'
      if (!progressing()) {
        batch.current = []
        m.current.shown.at = 0
      }
      batch.current.push(paper.id)
      setState((now) => ({ phase: 'loading', inside: [...now.inside, paper.id] }))
      wake()
      // the gulp, timed to the paper reaching the bottom
      later(360, () => {
        m.current.wide.speed += 1.9
        m.current.tall.speed -= 2.6
        wake()
        void send(paper, body)
      })
    })
  }
  const progressing = () => batch.current.some((id) => (bodies.current.get(id)?.part ?? 1) < 1)

  /** Upload one paper, for real or pretending, and tell when all are done. */
  const send = async (paper: Paper, body: Body) => {
    const report = (part: number) => {
      body.part = clamp(part)
      setPercent(Math.round(progress() * 100))
      wake()
    }
    try {
      if (upload && paper.file) await upload(paper.file, report)
      else
        await new Promise<void>((done) => {
          const length = seconds * 1000 * (0.8 + Math.random() * 0.4)
          const start = performance.now()
          const step = () => {
            if (body.place !== 'in' && body.place !== 'over') return done()
            const t = clamp((performance.now() - start) / length)
            // it comes in spurts, as uploads do
            report(t + Math.sin(t * Math.PI * 3) * 0.05 * (1 - t))
            if (t < 1) later(40, step)
            else done()
          }
          step()
        })
      report(1)
      if (progressing()) return
      setState((now) => ({ ...now, phase: 'done' }))
      m.current.wide.speed -= 1.1
      m.current.tall.speed += 2.2
      wake()
    } catch {
      // it did not go through: the folder spits the paper back out
      body.part = 1
      body.place = paper.sample ? 'desk' : 'out'
      body.y.speed = -900
      setState((now) => {
        const inside = now.inside.filter((id) => id !== paper.id)
        return { phase: !inside.length ? 'empty' : progressing() ? 'loading' : 'done', inside }
      })
      wake()
    }
  }

  /** Files from the computer, dropped at a point or picked. */
  const receive = (files: File[], at = { x: MOUTH.x, y: -50 }) => {
    if (!files.length) return
    const fresh = files.map((file): Paper => ({
      id: ++ids,
      name: file.name,
      size: file.size,
      src: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
      file,
      sample: false,
    }))
    fresh.forEach((paper, i) => {
      bodies.current.set(paper.id, {
        x: spring(at.x + i * 8),
        y: spring(at.y),
        turn: spring(i * 5 - 4),
        size: spring(0.5),
        place: 'desk',
        home: { x: at.x, turn: i % 2 ? 6 : -6 },
        slot: 0,
        part: 0,
      })
      swallow(paper, i * 150)
    })
    setPapers((now) => [...now, ...fresh])
    onFiles?.(files)
  }

  /** Everything jumps back out: samples to the desk, the rest away. */
  const empty = () => {
    const s = m.current
    s.emptying = true
    const order = [...state.inside].reverse()
    order.forEach((id, i) =>
      later(120 + i * 90, () => {
        const body = bodies.current.get(id)
        if (!body) return
        body.place = papers.find((p) => p.id === id)?.sample ? 'desk' : 'out'
        body.y.speed = -1150
        body.turn.speed = (i % 2 ? 1 : -1) * 260
        s.tall.speed += 1.6
        wake()
      }),
    )
    batch.current = []
    s.shown.at = 0
    setState({ phase: 'empty', inside: [] })
    setPercent(0)
    later(260 + order.length * 90, () => {
      s.emptying = false
      wake()
    })
    // once out of sight, your own files are let go
    later(1400, () => {
      const gone = papers.filter((paper) => bodies.current.get(paper.id)?.place === 'out')
      gone.forEach((paper) => {
        if (paper.src) URL.revokeObjectURL(paper.src)
        bodies.current.delete(paper.id)
      })
      setPapers((now) => now.filter((paper) => !gone.includes(paper)))
    })
    wake()
  }

  // every paper gets a body before the screen is drawn
  useLayoutEffect(() => {
    papers.forEach(bodyOf)
    paint()
    // both read everything from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [papers])

  const alive = useRef(papers)
  useEffect(() => {
    alive.current = papers
  }, [papers])
  useEffect(() => {
    const s = m.current
    const waiting = timers
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      waiting.current.forEach((t) => window.clearTimeout(t))
      waiting.current.clear()
      alive.current.forEach((p) => !p.sample && p.src && URL.revokeObjectURL(p.src))
    }
  }, [])

  /** A pointer's place in the frame, whatever size it is drawn at. */
  const place = (event: { clientX: number; clientY: number }) => {
    const box = root.current!.getBoundingClientRect()
    const k = box.width / W
    return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k }
  }

  const grab = (event: React.PointerEvent, paper: Paper) => {
    const body = bodies.current.get(paper.id)
    if (event.button !== 0 || hand.current || body?.place !== 'desk') return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // scripted pointers (the demo) have nothing to capture
    }
    const { x, y } = place(event)
    hand.current = { id: paper.id, pointer: event.pointerId, dx: x - body.x.at, dy: y - body.y.at, x, y, moved: 0 }
    body.place = 'held'
    wake()
  }
  const follow = (event: React.PointerEvent) => {
    const g = hand.current
    if (!g || g.pointer !== event.pointerId) return
    const { x, y } = place(event)
    g.moved = Math.max(g.moved, Math.hypot(x - g.x, y - g.y))
    Object.assign(g, { x, y })
    wake()
  }
  const drop = (event: React.PointerEvent, paper: Paper) => {
    const g = hand.current
    if (!g || g.pointer !== event.pointerId) return
    hand.current = null
    const body = bodies.current.get(paper.id)!
    body.place = 'desk'
    // let go near the folder it goes in; anywhere else, back to the desk
    if (event.type === 'pointerup' && Math.hypot(g.x - g.dx - MOUTH.x, g.y - g.dy - 110) < 115) swallow(paper)
    wake()
  }

  const onDrag = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    m.current.guest = place(event)
    wake()
  }
  const endDrag = () => {
    m.current.guest = null
    wake()
  }

  const count = state.inside.length
  const size = papers.filter((p) => state.inside.includes(p.id)).reduce((sum, p) => sum + p.size, 0)
  const summary = `${count} ${count === 1 ? 'archivo' : 'archivos'}`

  return (
    <div
      ref={root}
      className="drop"
      data-phase={state.phase}
      style={{ width: W, height: H, '--p': 0 } as CSSProperties}
      onDragEnter={onDrag}
      onDragOver={onDrag}
      onDragLeave={(event) => !root.current?.contains(event.relatedTarget as Node) && endDrag()}
      onDrop={(event) => {
        event.preventDefault()
        endDrag()
        receive([...event.dataTransfer.files], place(event))
      }}
    >
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          receive([...(event.target.files ?? [])])
          event.target.value = ''
        }}
      />
      <svg className="drop-back" viewBox="0 0 172 126" aria-hidden="true">
        <path d="M0 22C0 9.8 9.8 0 22 0h31c6 0 9.6 2.2 13.4 6.4l3 3.3c2.8 3.1 5.6 4.3 10 4.3H150c12.2 0 22 9.8 22 22v68c0 12.2-9.8 22-22 22H22c-12.2 0-22-9.8-22-22Z" />
      </svg>
      {papers.map((paper) => {
        const inside = state.inside.includes(paper.id)
        return (
          <button
            key={paper.id}
            ref={(el) => {
              if (el) items.current.set(paper.id, el)
              else items.current.delete(paper.id)
            }}
            type="button"
            className="drop-paper"
            aria-label={`Subir ${paper.name}`}
            tabIndex={inside || !paper.sample ? -1 : 0}
            aria-hidden={inside || undefined}
            onPointerDown={(event) => grab(event, paper)}
            onPointerMove={follow}
            onPointerUp={(event) => {
              const tapped = hand.current?.id === paper.id && hand.current.moved < 4
              drop(event, paper)
              if (tapped) swallow(paper)
            }}
            onPointerCancel={(event) => drop(event, paper)}
            onClick={(event) => event.detail === 0 && swallow(paper)}
          >
            {paper.src ? (
              <img src={paper.src} alt="" draggable={false} />
            ) : (
              <span className="drop-sheet">{paper.name.split('.').pop()?.slice(0, 4)}</span>
            )}
          </button>
        )
      })}
      <button
        type="button"
        className="drop-flap"
        aria-label={`${label}, o pulsa para elegirlos`}
        onClick={() => picker.current?.click()}
        onPointerEnter={() => {
          m.current.hover = true
          wake()
        }}
        onPointerLeave={() => {
          m.current.hover = false
          wake()
        }}
      >
        <span className="drop-face" aria-hidden="true">
          <span className="drop-label">{label}</span>
          <span className="drop-count">
            {percent}
            <small>%</small>
          </span>
          <span className="drop-done">
            <svg width="20" height="20" viewBox="0 0 22 22">
              <path d="M5.5 11.5 9.5 15.5 16.5 7" />
            </svg>
            <span>
              {summary}
              <small>{weight(size)}</small>
            </span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className="drop-empty"
        tabIndex={state.phase === 'done' ? 0 : -1}
        aria-hidden={state.phase !== 'done'}
        onClick={() => state.phase === 'done' && empty()}
      >
        Vaciar
      </button>
      <span className="drop-sr" aria-live="polite">
        {state.phase === 'loading' && `Subiendo ${summary}`}
        {state.phase === 'done' && `Listo: ${summary}`}
      </span>
    </div>
  )
}
