import { type CSSProperties, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CONTACTS, DOMAINS, cycle, eats, endings } from './complete'

/*
 * Ghost suggestion: the rest of the address waits behind the caret in thin,
 * watered ink. Type a letter it expected and the ghost simply loses that
 * letter; type one it did not and the old ending dissolves to the right while
 * a new one fades in. Under the pointer the ink darkens a little and a "Tab"
 * key shows; press it (or tap the ghost) and the letters ink in from left to
 * right with a small hop. Up and down roll through the other endings like a
 * drum; Escape draws the ghost back into the caret.
 */

interface GhostSuggestionProps {
  /** How dark the ghost ink is, in percent. */
  ink?: number
  /** Addresses it knows. */
  contacts?: readonly string[]
  /** Domains it offers after the "@". */
  domains?: readonly string[]
  placeholder?: string
}

type Enter = 'fade' | 'below' | 'above'
type Leave = 'dissolve' | 'up' | 'down' | 'retract'

interface Leaving {
  text: string
  left: number
  kind: Leave
  key: number
}

const letters = (text: string, className: string) =>
  [...text].map((char, i) => (
    <span key={i} className={className} style={{ '--i': i } as CSSProperties}>
      {char}
    </span>
  ))

export function GhostSuggestion({
  ink = 35,
  contacts = CONTACTS,
  domains = DOMAINS,
  placeholder = 'nombre@correo.com',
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
  const count = useRef(0)

  const list = dismissed ? [] : endings(value, [...contacts], [...domains])
  const at = Math.min(pick, Math.max(0, list.length - 1))
  const ghost = list[at] ?? ''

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

  /** Sends the ghost you see away, and lets the next one come in from the given side. */
  const swap = (leave: Leave, come: Enter) => {
    if (ghost) setLeaving({ text: ghost, left: typed.current?.offsetWidth ?? 0, kind: leave, key: ++count.current })
    setEnter({ kind: come, key: ++count.current })
  }

  const type = (next: string) => {
    if (ghost && !eats(value, next, ghost)) swap('dissolve', 'fade')
    else if (!ghost) setEnter({ kind: 'fade', key: ++count.current })
    setValue(next)
    setPick(0)
    setDismissed(false)
  }

  const accept = () => {
    if (!ghost) return
    const full = value + ghost
    setInked({ from: value.length, key: ++count.current })
    setValue(full)
    setPick(0)
    setNews(`Completado: ${full}`)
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
    } else if (ghost && list.length > 1 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      swap(step > 0 ? 'up' : 'down', step > 0 ? 'below' : 'above')
      setPick(cycle(at, list.length, step))
    } else if (ghost && event.key === 'Escape') {
      event.preventDefault()
      swap('retract', 'fade')
      setDismissed(true)
    }
  }

  return (
    <div className="ghost" data-has={ghost ? '' : undefined} style={{ '--ink': ink / 100 } as CSSProperties}>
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
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-autocomplete="inline"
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

      {ghost && (
        <span className="ghost-keys" aria-hidden="true">
          {list.length > 1 && (
            <span className="ghost-count">
              {at + 1}/{list.length}
            </span>
          )}
          <span
            className="ghost-key"
            onPointerDown={(event) => {
              event.preventDefault()
              accept()
            }}
          >
            <span className="ghost-key-word">Tab</span>
            <svg className="ghost-key-arrow" viewBox="0 0 16 16">
              <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" />
            </svg>
          </span>
        </span>
      )}

      <p id={`${id}-hint`} className="ghost-hidden">
        Tab o flecha derecha acepta la sugerencia, arriba y abajo la cambian, Escape la descarta.
      </p>
      <p className="ghost-hidden" role="status">
        {news}
      </p>
    </div>
  )
}
