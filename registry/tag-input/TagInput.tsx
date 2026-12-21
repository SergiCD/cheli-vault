import { type ClipboardEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react'
import { clean, shakePath, split, springPath, twinOf } from './tags'

/*
 * Tag input: a card of tags, for a post or a project. What you type sets into
 * a thin pill when you press Enter or a comma: the word squashes into it and
 * bounces, and the tags around it make room on a spring. Under the mouse, a
 * dashed slot waits where the next tag will land; over a tag, its × shows.
 * Backspace on an empty field marks the last tag, and a second press pops
 * it. A tag you already have does not raise an error: the twin shakes and
 * the new word flies into it and melts. Paste a list with commas and every
 * word becomes a tag.
 */

interface TagInputProps {
  /** The tags it starts with. */
  tags?: readonly string[]
  /** Most tags it takes. */
  max?: number
  /** Gum in greys, or each tag in one of the chart colours. */
  color?: 'Grises' | 'Color'
  label?: string
  placeholder?: string
  onChange?: (tags: string[]) => void
}

interface Place {
  x: number
  y: number
}

interface Tag {
  id: number
  label: string
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Plays a spring path as keyframes, at 60 frames a second. */
function play(element: Element | null | undefined, path: number[], frame: (v: number) => Keyframe) {
  if (!element || calm()) return undefined
  return element.animate(path.map(frame), { duration: (path.length / 60) * 1000, easing: 'linear' })
}

export function TagInput({
  tags: start = ['Diseño', 'React', 'Movimiento'],
  max = 8,
  color = 'Grises',
  label = 'Etiquetas',
  placeholder = 'Añade una…',
  onChange,
}: TagInputProps) {
  const next = useRef(start.length)
  const [tags, setTags] = useState<Tag[]>(() => start.map((label, id) => ({ id, label })))
  const [draft, setDraft] = useState('')
  const [marked, setMarked] = useState(false)
  const [leaving, setLeaving] = useState<readonly number[]>([])
  const [news, setNews] = useState('')
  const [flight, setFlight] = useState<{ label: string; key: number } | null>(null)

  const field = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const slot = useRef<HTMLSpanElement>(null)
  const chips = useRef(new Map<number, HTMLSpanElement>())
  const places = useRef(new Map<number | 'slot', Place>())
  const born = useRef<number[]>([])

  const full = tags.length - leaving.length >= max

  const commit = (list: Tag[], said: string) => {
    setTags(list)
    setNews(said)
    onChange?.(list.filter((tag) => !leaving.includes(tag.id)).map((tag) => tag.label))
  }

  // After every change, each tag and the slot glide from where they were to
  // where they are now, and a newborn tag bounces into shape.
  useLayoutEffect(() => {
    const before = places.current
    const now = new Map<number | 'slot', Place>()
    const move = (key: number | 'slot', element: HTMLElement | null) => {
      if (!element) return
      // Offsets inside the field ignore transforms and the page around it, so
      // a glide still running, or the whole field moving, never counts.
      const box = { x: element.offsetLeft, y: element.offsetTop }
      now.set(key, box)
      const was = before.get(key)
      if (!was) return
      const dx = was.x - box.x
      const dy = was.y - box.y
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return
      play(element, springPath(1, 0, 380, 22), (v) => ({ transform: `translate(${dx * v}px, ${dy * v}px)` }))
    }
    for (const [id, element] of chips.current) move(id, element)
    move('slot', slot.current)
    places.current = now

    for (const id of born.current) {
      const gum = chips.current.get(id)?.firstElementChild
      // Tall and thin as it leaves the field, then wide and flat, then round.
      play(gum, springPath(0.45, 1, 520, 13), (v) => ({
        transform: `scale(${v}, ${1 + (1 - v) * 0.55})`,
        opacity: Math.min(1, v * 1.6),
      }))
    }
    born.current = []
  })

  const add = (text: string) => {
    const label = clean(text)
    if (!label) return
    const twin = twinOf(
      tags.filter((tag) => !leaving.includes(tag.id)).map((tag) => tag.label),
      label,
    )
    const alive = tags.filter((tag) => !leaving.includes(tag.id))
    setDraft('')
    setMarked(false)
    if (twin !== -1) {
      // The new word flies into its twin and melts; the twin shakes it off.
      const twinTag = alive[twin]
      setFlight({ label, key: Date.now() })
      play(chips.current.get(twinTag.id)?.firstElementChild, shakePath(5), (x) => ({
        transform: `translateX(${x}px)`,
      }))
      setNews(`Ya tienes «${twinTag.label}»`)
      return
    }
    if (full) {
      play(field.current, shakePath(4), (x) => ({ transform: `translateX(${x}px)` }))
      setNews(`Máximo de ${max} etiquetas`)
      return
    }
    const tag = { id: next.current++, label }
    born.current.push(tag.id)
    commit([...tags, tag], `Añadida «${label}»`)
  }

  const remove = (id: number) => {
    const tag = tags.find((t) => t.id === id)
    if (!tag || leaving.includes(id)) return
    setMarked(false)
    const done = () => {
      setLeaving((ids) => ids.filter((i) => i !== id))
      setTags((list) => list.filter((t) => t.id !== id))
    }
    // A pop: it swells a little, then shrinks away; the rest close the gap.
    const pop = play(chips.current.get(id)?.firstElementChild, springPath(1, 0, 300, 20, 4), (v) => ({
      transform: `scale(${Math.max(0, v)})`,
      opacity: Math.max(0, Math.min(1, v * 2)),
    }))
    if (pop) {
      setLeaving((ids) => [...ids, id])
      pop.onfinish = done
    } else done()
    setNews(`Quitada «${tag.label}»`)
    onChange?.(tags.filter((t) => t.id !== id && !leaving.includes(t.id)).map((t) => t.label))
  }

  const alive = tags.filter((tag) => !leaving.includes(tag.id))
  const last = alive.at(-1)

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      add(draft)
    } else if (event.key === 'Backspace' && draft === '' && last) {
      event.preventDefault()
      if (marked) remove(last.id)
      else {
        setMarked(true)
        setNews(`«${last.label}» se quitará si vuelves a pulsar Retroceso`)
      }
    } else if (event.key === 'ArrowLeft' && input.current?.selectionStart === 0 && last) {
      event.preventDefault()
      focusChip(alive.length - 1)
    } else if (event.key === 'Escape') {
      setMarked(false)
    }
  }

  /** A list in one go (pasted, or typed faster than a frame): every new word becomes a tag. */
  const addMany = (text: string) => {
    const have = alive.map((tag) => tag.label)
    const fresh = split(text)
      .filter((label) => twinOf(have, label) === -1)
      .slice(0, Math.max(0, max - alive.length))
    if (!fresh.length) return
    const added = fresh.map((label) => ({ id: next.current++, label }))
    born.current.push(...added.map((tag) => tag.id))
    commit([...tags, ...added], `Añadidas ${added.length} etiquetas`)
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text')
    if (!/[,;\n]/.test(text)) return
    event.preventDefault()
    addMany(text)
  }

  const focusChip = (index: number) => {
    const tag = alive[index]
    if (!tag) return input.current?.focus()
    chips.current.get(tag.id)?.querySelector('button')?.focus()
  }

  const onChipKey = (event: KeyboardEvent<HTMLButtonElement>, index: number, id: number) => {
    if (event.key === 'ArrowLeft') focusChip(Math.max(0, index - 1))
    else if (event.key === 'ArrowRight') focusChip(index + 1)
    else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      remove(id)
      focusChip(index - 1 >= 0 ? index - 1 : alive.length)
    } else return
    event.preventDefault()
  }

  return (
    <div className="tag" data-color={color === 'Color' || undefined} data-full={full || undefined}>
      <div className="tag-head">
        <span>{label}</span>
        <span className="tag-count" aria-hidden="true">
          {alive.length}/{max}
        </span>
      </div>
      <div ref={field} className="tag-field" onClick={() => input.current?.focus()}>
        {tags.map((tag, index) => {
          const gone = leaving.includes(tag.id)
          return (
            <span
              key={tag.id}
              ref={(element) => {
                if (element) chips.current.set(tag.id, element)
                else chips.current.delete(tag.id)
              }}
              className="tag-chip"
              data-marked={(marked && tag.id === last?.id) || undefined}
              data-leaving={gone || undefined}
              data-hue={(tag.id % 5) + 1}
            >
              <span className="tag-gum">
                <i className="tag-dot" aria-hidden="true" />
                <span className="tag-label">{tag.label}</span>
                <button
                  type="button"
                  className="tag-x"
                  aria-label={`Quitar ${tag.label}`}
                  tabIndex={gone ? -1 : 0}
                  onClick={(event) => {
                    event.stopPropagation()
                    remove(tag.id)
                  }}
                  onKeyDown={(event) => onChipKey(event, index, tag.id)}
                >
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M3.5 3.5l5 5M8.5 3.5l-5 5" />
                  </svg>
                </button>
              </span>
            </span>
          )
        })}

        <span ref={slot} className="tag-slot" data-filled={draft !== '' || undefined} data-value={draft || placeholder}>
          <input
            ref={input}
            className="tag-input"
            value={draft}
            size={1}
            aria-label="Nueva etiqueta"
            placeholder={full ? '' : placeholder}
            readOnly={full}
            onChange={(event) => {
              const value = event.target.value
              if (value.includes(',')) {
                const words = value.split(',').slice(0, -1)
                if (words.length > 1) {
                  addMany(words.join(','))
                  return setDraft(value.slice(value.lastIndexOf(',') + 1))
                }
                return add(words[0])
              }
              setDraft(value)
              setMarked(false)
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => setMarked(false)}
          />
          {flight && (
            <span
              key={flight.key}
              aria-hidden="true"
              className="tag-flight"
              ref={(element) => {
                if (!element || element.dataset.flown) return
                element.dataset.flown = ''
                const target = [...chips.current.values()].find(
                  (chip) => twinOf([chip.textContent ?? ''], flight.label) === 0,
                )
                const from = element.getBoundingClientRect()
                const to = target?.getBoundingClientRect() ?? from
                const dx = to.left + to.width / 2 - (from.left + from.width / 2)
                const dy = to.top + to.height / 2 - (from.top + from.height / 2)
                const trip = play(element, springPath(0, 1, 260, 20), (v) => ({
                  transform: `translate(${dx * v}px, ${dy * v}px) scale(${1 - 0.6 * Math.min(1, v)})`,
                  opacity: Math.max(0, 1 - v),
                }))
                if (trip) trip.onfinish = () => setFlight(null)
                else setFlight(null)
              }}
            >
              {flight.label}
            </span>
          )}
        </span>
      </div>

      <p className="tag-hint" aria-hidden="true">
        {full ? 'Has llegado al máximo' : 'Enter o coma para añadir'}
      </p>
      <p className="tag-news" role="status">
        {news}
      </p>
    </div>
  )
}
