import { type CSSProperties, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CONTACTS, DOMAINS, NAMES, eats, endings, nameOf, step } from './complete'

/*
 * Ghost suggestion: the "To" line of a new message. The rest of the address
 * waits behind the caret in thin, watered ink, and under the field the
 * people it could be sit on a drum: the one in the ghost faces you, the next
 * ones curve away above and below. Up and down (or the wheel) roll the drum
 * on a spring and the ghost changes with it, the old ending leaving the way
 * the drum turns. Type a letter it expected and the ghost simply loses that
 * letter; type another and the ending dissolves to the right. Tab, the arrow
 * right, a tap on the ghost or on a row inks the letters in from left to
 * right. Escape draws the ghost back into the caret and folds the drum away.
 */

interface GhostSuggestionProps {
  /** How dark the ghost ink is, in percent. */
  ink?: number
  /** Addresses it knows. */
  contacts?: readonly string[]
  /** Who is behind each known address. */
  names?: Readonly<Record<string, string>>
  /** Domains it offers after the "@". */
  domains?: readonly string[]
  label?: string
}

type Enter = 'fade' | 'below' | 'above'
type Leave = 'dissolve' | 'up' | 'down' | 'retract'

interface Leaving {
  text: string
  left: number
  kind: Leave
  key: number
}

/** How far apart two rows of the drum are, in degrees. */
const TURN = 26

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const letters = (text: string, className: string) =>
  [...text].map((char, i) => (
    <span key={i} className={className} style={{ '--i': i } as CSSProperties}>
      {char}
    </span>
  ))

export function GhostSuggestion({
  ink = 35,
  contacts = CONTACTS,
  names = NAMES,
  domains = DOMAINS,
  label = 'Nuevo mensaje',
}: GhostSuggestionProps) {
  const id = useId()
  const [value, setValue] = useState('')
  const [pick, setPick] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [enter, setEnter] = useState<{ kind: Enter; key: number }>({ kind: 'fade', key: 0 })
  const [leaving, setLeaving] = useState<Leaving | null>(null)
  const [inked, setInked] = useState<{ from: number; key: number } | null>(null)
  const [news, setNews] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const line = useRef<HTMLSpanElement>(null)
  const typed = useRef<HTMLSpanElement>(null)
  const drum = useRef<HTMLDivElement>(null)
  const rows = useRef<(HTMLButtonElement | null)[]>([])
  const count = useRef(0)
  const roll = useRef({ pos: 0, speed: 0, goal: 0, raf: 0, last: 0, list: '' })

  const list = dismissed ? [] : endings(value, [...contacts], [...domains])
  const at = Math.min(pick, Math.max(0, list.length - 1))
  const ghost = list[at] ?? ''
  const listKey = list.join('|')

  // The drawn text follows the input when it scrolls sideways.
  useLayoutEffect(() => {
    if (line.current && input.current) line.current.style.translate = `${-input.current.scrollLeft}px 0`
  })

  // Clear the letters that finished leaving or inking in.
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => setLeaving(null), 420 + leaving.text.length * 14)
    return () => clearTimeout(timer)
  }, [leaving])
  useEffect(() => {
    if (!inked) return
    const timer = setTimeout(() => setInked(null), 520 + (value.length - inked.from) * 22)
    return () => clearTimeout(timer)
  }, [inked, value.length])

  /* ── the drum ─────────────────────────────────────────── */

  const paint = () => {
    const { pos } = roll.current
    rows.current.forEach((row, i) => {
      if (!row) return
      const d = i - pos
      const far = Math.abs(d)
      // each row sits on a cylinder whose axis lies RADIUS behind the band
      row.style.transform = `rotateX(${-d * TURN}deg)`
      row.style.opacity = String(Math.max(0, 1 - far * 0.38))
      row.toggleAttribute('data-front', far < 0.5)
    })
  }

  const spin = () => {
    const r = roll.current
    if (calm()) {
      r.pos = at
      r.speed = 0
      return paint()
    }
    if (r.raf) return
    r.last = 0
    const tick = (now: number) => {
      const time = r.last ? Math.min(0.05, (now - r.last) / 1000) : 1 / 60
      r.last = now
      let moving = true
      for (let left = time; left > 0; left -= 1 / 240) {
        r.speed += ((r.goal - r.pos) * 260 - r.speed * 21) / 240
        r.pos += r.speed / 240
        moving = Math.abs(r.goal - r.pos) > 0.001 || Math.abs(r.speed) > 0.01
      }
      if (!moving) {
        r.pos = r.goal
        r.speed = 0
      }
      paint()
      r.raf = moving ? requestAnimationFrame(tick) : 0
    }
    r.raf = requestAnimationFrame(tick)
  }

  // A new list starts with its first row in front; a new pick rolls to it.
  useLayoutEffect(() => {
    const r = roll.current
    r.goal = at
    if (r.list !== listKey) {
      r.list = listKey
      r.pos = at
      r.speed = 0
      paint()
      return
    }
    spin()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paint and spin read refs only
  }, [at, listKey])

  useEffect(() => {
    const r = roll.current
    return () => {
      cancelAnimationFrame(r.raf)
      r.raf = 0
    }
  }, [])

  /** Sends the ghost you see away, and lets the next one come in from the given side. */
  const swap = (leave: Leave, come: Enter) => {
    if (ghost) setLeaving({ text: ghost, left: typed.current?.offsetWidth ?? 0, kind: leave, key: ++count.current })
    setEnter({ kind: come, key: ++count.current })
  }

  /** Rolls the drum one row; at either end it bumps and comes back. */
  const turn = (by: 1 | -1) => {
    const goal = step(at, list.length, by)
    if (goal === at) {
      roll.current.speed += by * 7
      spin()
      return
    }
    swap(by > 0 ? 'up' : 'down', by > 0 ? 'below' : 'above')
    setPick(goal)
    setNews(nameOf(value + list[goal], names))
  }

  // The wheel rolls the drum, one row per notch, without scrolling the page.
  const turnRef = useRef(turn)
  useLayoutEffect(() => {
    turnRef.current = turn
  })
  useEffect(() => {
    const el = drum.current
    if (!el) return
    let pile = 0
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      pile += event.deltaY
      if (Math.abs(pile) < 28) return
      turnRef.current(pile > 0 ? 1 : -1)
      pile = 0
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const type = (next: string) => {
    if (ghost && !eats(value, next, ghost)) swap('dissolve', 'fade')
    else if (!ghost) setEnter({ kind: 'fade', key: ++count.current })
    setValue(next)
    setPick(0)
    setDismissed(false)
  }

  const accept = (ending = ghost) => {
    if (!ending) return
    const full = value + ending
    setInked({ from: value.length, key: ++count.current })
    setValue(full)
    setPick(0)
    setNews(`Para ${nameOf(full, names)}: ${full}`)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(full.length, full.length)
    })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const end = event.currentTarget.selectionStart === value.length
    if (ghost && (event.key === 'Tab' || (event.key === 'ArrowRight' && end)) && !event.shiftKey) {
      event.preventDefault()
      accept()
    } else if (ghost && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      turn(event.key === 'ArrowDown' ? 1 : -1)
    } else if (ghost && event.key === 'Escape') {
      event.preventDefault()
      swap('retract', 'fade')
      setDismissed(true)
    }
  }

  return (
    <div
      className="ghost"
      data-has={ghost ? '' : undefined}
      data-open={list.length > 0 || undefined}
      style={{ '--ink': ink / 100 } as CSSProperties}
    >
      <div className="ghost-head">
        <span>{label}</span>
        <span className="ghost-keys" aria-hidden="true">
          <span className="ghost-key ghost-key-roll">↑↓</span>
          <span
            className="ghost-key ghost-key-tab"
            onPointerDown={(event) => {
              event.preventDefault()
              accept()
            }}
          >
            Tab
          </span>
        </span>
      </div>

      <div className="ghost-field" onClick={() => input.current?.focus()}>
        <label htmlFor={id} className="ghost-label">
          Para
        </label>
        <div className="ghost-box">
          <input
            ref={input}
            id={id}
            className="ghost-input"
            type="email"
            inputMode="email"
            value={value}
            placeholder={ghost ? '' : 'nombre@correo.com'}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            role="combobox"
            aria-expanded={list.length > 0}
            aria-controls={`${id}-drum`}
            aria-activedescendant={ghost ? `${id}-row-${at}` : undefined}
            aria-autocomplete="both"
            aria-describedby={`${id}-hint`}
            onChange={(event) => type(event.target.value)}
            onKeyDown={onKeyDown}
            onScroll={(event) => {
              if (line.current) line.current.style.translate = `${-event.currentTarget.scrollLeft}px 0`
            }}
          />
          <span ref={line} className="ghost-line" aria-hidden="true">
            <span ref={typed} className="ghost-typed">
              {inked ? (
                <>
                  {value.slice(0, inked.from)}
                  <span key={inked.key}>{letters(value.slice(inked.from), 'ghost-ink')}</span>
                </>
              ) : (
                value
              )}
            </span>
            {ghost && (
              <span
                key={enter.key}
                className="ghost-rest"
                data-enter={enter.kind}
                data-whole={value ? undefined : ''}
                onPointerDown={(event) => {
                  event.preventDefault()
                  accept()
                }}
              >
                {letters(ghost, 'ghost-letter')}
              </span>
            )}
            {leaving && (
              <span
                key={leaving.key}
                className="ghost-leaving"
                data-kind={leaving.kind}
                style={{ left: leaving.left, '--n': leaving.text.length } as CSSProperties}
              >
                {letters(leaving.text, 'ghost-letter')}
              </span>
            )}
          </span>
        </div>
      </div>

      <div className="ghost-fold">
        <div className="ghost-fold-inner">
          <div ref={drum} id={`${id}-drum`} className="ghost-drum" role="listbox" aria-label="Sugerencias">
            {list.map((ending, i) => {
              const full = value + ending
              const name = nameOf(full, names)
              return (
                <button
                  key={`${listKey}-${i}`}
                  ref={(el) => {
                    rows.current[i] = el
                  }}
                  id={`${id}-row-${i}`}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={i === at}
                  className="ghost-row"
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => (i === at ? accept() : (setPick(i), setNews(name)))}
                >
                  <span className="ghost-face" aria-hidden="true">
                    {name.charAt(0).toUpperCase()}
                  </span>
                  <span className="ghost-name">{name}</span>
                  <span className="ghost-mail">{full}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <p id={`${id}-hint`} className="ghost-hidden">
        Tab o flecha derecha acepta la sugerencia, arriba y abajo giran la lista, Escape la descarta.
      </p>
      <p className="ghost-hidden" role="status">
        {news}
      </p>
    </div>
  )
}
