import { type CSSProperties, type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { handleAt, LENS, pull, ROUND, search, type SearchItem, type Spring, TEXT } from './search'

/*
 * Search bar: a round button that stretches into the bar. The magnifier lets
 * go of its handle, which stands up and becomes the text cursor. Close it and
 * the lens swallows what you wrote, letter by letter. Under the pointer the
 * button already stretches a little and the handle swings loose on its joint.
 */

const W = 300
const ROW = 46
/** Room around the rows, under the bar. */
const PAD = 6

interface SearchBarProps {
  items: readonly SearchItem[]
  placeholder?: string
  /** How many results it shows at most. */
  most?: number
  /** How much it overshoots when it opens, 0 to 100. */
  bounce?: number
  onSelect?: (item: SearchItem) => void
}

const spring = (at: number): Spring => ({ at, speed: 0 })
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function SearchBar({ items, placeholder = 'Buscar', most = 3, bounce = 50, onSelect }: SearchBarProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  /** Something was picked: the list goes until you write again. */
  const [picked, setPicked] = useState(false)
  const [active, setActive] = useState(0)
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const ghost = useRef<HTMLSpanElement>(null)
  const found = search(items, query, most)
  const rows = !open || picked ? 0 : Math.max(1, found.length)
  const m = useRef({
    raf: 0,
    last: 0,
    open: false,
    /** The lens is eating: the bar waits. */
    eating: false,
    tall: ROUND,
    bounce,
    wide: spring(ROUND),
    high: spring(ROUND),
    cursor: spring(0),
    grip: spring(0),
    lens: spring(1),
    /** The pointer is over the closed button. */
    near: false,
    /** How far the handle swings on its joint under the pointer. */
    loose: spring(0),
  })

  function paint() {
    const s = m.current
    if (!box.current) return
    box.current.style.width = `${Math.max(ROUND - 6, s.wide.at).toFixed(2)}px`
    box.current.style.height = `${s.high.at.toFixed(2)}px`
    const [lens, grip, cursor] = box.current.querySelector('svg')!.children
    const { at } = s.lens
    lens.setAttribute('transform', `translate(${LENS.x} ${LENS.y}) scale(${at.toFixed(3)})`)
    grip.setAttribute('transform', `translate(31 31) scale(${s.grip.at.toFixed(3)})`)
    const bar = handleAt(s.cursor.at)
    // loosened, the handle swings on the joint where it meets the lens
    const turn = (s.loose.at * 16 * Math.PI) / 180
    if (turn) {
      const [dx, dy] = [bar.x2 - bar.x1, bar.y2 - bar.y1]
      bar.x2 = bar.x1 + dx * Math.cos(turn) - dy * Math.sin(turn)
      bar.y2 = bar.y1 + dx * Math.sin(turn) + dy * Math.cos(turn)
    }
    for (const [name, value] of Object.entries(bar)) cursor.setAttribute(name, value.toFixed(2))
    // once it stands, the real text cursor takes over
    const there = s.open && s.cursor.at === 1
    box.current.toggleAttribute('data-there', there)
  }

  function run() {
    const s = m.current
    if (still()) {
      s.wide = spring(s.open ? W : ROUND)
      s.high = spring(s.tall)
      s.cursor = spring(+s.open)
      s.grip = spring(+s.open)
      paint()
      return
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      let moving = false
      for (let left = time; left > 0; left -= 1 / 120) {
        const dt = 1 / 120
        const open = s.open || s.eating
        const near = !open && s.near
        moving = pull(s.wide, open ? W : near ? ROUND + 10 : ROUND, open ? 230 : 300, 30 - s.bounce * 0.18, dt, 0.05)
        // it opens first, then drops the list
        const ready = !open || s.wide.at > W * 0.8
        if (pull(s.high, ready ? s.tall : s.high.at, 260, 25, dt, 0.05) || !ready) moving = true
        if (pull(s.cursor, +open, open ? 130 : 260, open ? 21 : 28, dt, 0.004)) moving = true
        // a new handle grows once the old one has gone
        if (pull(s.grip, open && s.cursor.at > 0.92 ? 1 : 0, open ? 380 : 900, open ? 17 : 60, dt)) moving = true
        if (pull(s.lens, 1, 520, 17, dt)) moving = true
        if (pull(s.loose, near ? 1 : 0, 260, near ? 9 : 16, dt)) moving = true
      }
      paint()
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /** Over the closed button: it stretches a little and the handle loosens. */
  function lean(on: boolean) {
    const s = m.current
    if (s.near === on) return
    s.near = on
    run()
  }

  function unfold() {
    const s = m.current
    if (s.open || !input.current) return
    s.open = true
    s.near = false
    setOpen(true)
    // inside the press, or phones keep the keyboard away
    input.current.inert = false
    input.current.focus({ preventScroll: true })
    run()
  }

  async function fold(back = true) {
    const s = m.current
    if (!s.open) return
    s.open = false
    s.eating = true
    setOpen(false)
    run()
    if (query && ghost.current && !still()) {
      const letters = [...ghost.current.children] as HTMLElement[]
      const each = Math.min(34, 320 / letters.length)
      const bites = letters.map((letter, i) => {
        const far = letter.offsetLeft + letter.offsetWidth / 2 + TEXT - LENS.x
        const bite = letter.animate(
          [
            { transform: 'none', opacity: 1 },
            { transform: `translate(${-far * 0.55}px, -7px) scale(0.85) rotate(-14deg)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${-far}px, 0) scale(0.1) rotate(-40deg)`, opacity: 1 },
          ],
          { duration: 210, delay: i * each, easing: 'ease-in', fill: 'both' },
        )
        return bite.finished.then(() => {
          s.lens.speed += 3.4
          run()
        })
      })
      await Promise.allSettled(bites)
    }
    s.eating = false
    setQuery('')
    setPicked(false)
    setActive(0)
    if (back && button.current) {
      button.current.inert = false
      button.current.focus({ preventScroll: true })
    }
    run()
  }

  function choose(index: number) {
    const item = found[index]
    if (!item) return
    setQuery(item.label)
    setPicked(true)
    onSelect?.(item)
    input.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const s = m.current
    s.tall = ROUND + (rows ? rows * ROW + PAD * 2 : 0)
    s.bounce = bounce
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the loop reads the rest from the ref
  }, [rows, bounce])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the parts once
  }, [])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') fold()
    else if (event.key === 'Enter') choose(active)
    else if (event.key === 'ArrowDown') setActive((i) => Math.min(found.length - 1, i + 1))
    else if (event.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1))
    else return
    event.preventDefault()
  }

  return (
    <div
      className="find"
      style={{ width: W, height: ROUND + most * ROW + PAD * 2 }}
      onBlur={(event) => {
        // left empty, it closes by itself
        if (!query && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) fold(false)
      }}
    >
      <div ref={box} className="find-box" data-open={open || undefined}>
        <svg viewBox={`0 0 ${W} ${ROUND}`} width={W} height={ROUND} aria-hidden="true">
          <circle r={LENS.r} />
          <line x1={0.6} y1={0.6} x2={6.5} y2={6.5} />
          <line className="find-cursor" />
        </svg>
        <button
          ref={button}
          type="button"
          className="find-open"
          aria-label="Buscar"
          inert={open}
          onClick={unfold}
          onPointerEnter={(event) => event.pointerType === 'mouse' && lean(true)}
          onPointerLeave={() => lean(false)}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && lean(true)}
          onBlur={() => lean(false)}
        />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={placeholder}
          aria-expanded={rows > 0}
          aria-controls={`${id}list`}
          aria-autocomplete="list"
          aria-activedescendant={rows && found[active] ? `${id}${found[active].id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          inert={!open}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPicked(false)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
        />
        <span ref={ghost} className="find-ghost" aria-hidden="true">
          {[...query].map((letter, i) => (
            <span key={i}>{letter}</span>
          ))}
        </span>
        <button
          type="button"
          className="find-close"
          aria-label="Cerrar la búsqueda"
          inert={!open}
          onClick={() => fold()}
        >
          <X size={17} strokeWidth={2.4} />
        </button>
        <div id={`${id}list`} className="find-list" role="listbox" aria-label="Resultados" inert={!rows}>
          <i style={{ '--row': active } as CSSProperties} data-on={found.length > 0 || undefined} />
          {found.map((item, i) => (
            <div
              key={item.id}
              id={`${id}${item.id}`}
              role="option"
              aria-selected={i === active}
              style={{ '--row': i } as CSSProperties}
              onPointerEnter={() => setActive(i)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(i)}
            >
              <span>
                {item.label.slice(0, item.from)}
                <b>{item.label.slice(item.from, item.to)}</b>
                {item.label.slice(item.to)}
              </span>
              <small>{item.kind}</small>
            </div>
          ))}
          {found.length === 0 && <p>Nada con «{query}»</p>}
        </div>
      </div>
      <p className="find-live" aria-live="polite">
        {rows > 0 && query && `${found.length} resultados`}
      </p>
    </div>
  )
}
