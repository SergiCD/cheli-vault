import { type CSSProperties, useRef, useState } from 'react'

/*
 * Image accordion: a row of tall slices of different pictures on a dark
 * plate. The slice under the mouse opens wide and the rest narrow to make
 * room; leaving the row shares the width out evenly again. Without hover
 * (touch), a tap opens a slice and keeps it open until another is tapped.
 * Each slice is a button, so Tab and the arrow keys walk the row too.
 */

export interface ImageAccordionItem {
  src: string
  alt: string
  title?: string
  /** Which part of the picture stays in view when the slice is narrow. */
  objectPosition?: string
}

const ITEMS: ImageAccordionItem[] = [
  { src: '/img/torii-fuji.jpg', alt: 'Un torii rojo con el monte Fuji detrás', title: 'Torii y Fuji' },
  { src: '/img/ginkgo-shrine.jpg', alt: 'Un santuario bajo un ginkgo amarillo', title: 'Ginkgo' },
  { src: '/img/double-arch.jpg', alt: 'Dos arcos de piedra en fila', title: 'Doble arco' },
  { src: '/img/garden-pagoda.jpg', alt: 'Una pagoda en un jardín', title: 'Pagoda' },
  { src: '/img/moss-guardian.jpg', alt: 'Una estatua de piedra cubierta de musgo', title: 'Guardián' },
]

interface ImageAccordionProps {
  items?: ImageAccordionItem[]
  /** How many times wider the open slice is than a closed one. */
  expand?: number
  /** Space between slices, in pixels. */
  gap?: number
  /** Corner radius of each slice, in pixels. */
  corner?: number
  /** Height of the row, in pixels or any CSS length. */
  height?: number | string
  /** Show the title on the open slice. */
  labels?: boolean
  className?: string
}

export function ImageAccordion({
  items = ITEMS,
  expand = 4,
  gap = 8,
  corner = 16,
  height = 320,
  labels = true,
  className,
}: ImageAccordionProps) {
  // what the mouse is over, what has keyboard focus, and what was tapped
  const [hovered, setHovered] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const open = hovered ?? focused ?? picked

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: items.length - 1,
    }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    buttons.current[(next + items.length) % items.length]?.focus()
  }

  return (
    <ul
      className={['acc', className].filter(Boolean).join(' ')}
      style={
        {
          '--gap': `${gap}px`,
          '--corner': `${corner}px`,
          height: typeof height === 'number' ? `${height}px` : height,
        } as CSSProperties
      }
      onPointerLeave={() => setHovered(null)}
    >
      {items.map((item, index) => (
        <li
          key={item.src}
          className="acc-panel"
          data-open={index === open || undefined}
          style={{ flexGrow: index === open ? expand : 1 }}
        >
          <button
            ref={(el) => {
              buttons.current[index] = el
            }}
            type="button"
            className="acc-button"
            aria-expanded={index === open}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setHovered(index)
            }}
            onClick={(event) => {
              // a mouse already opened it on hover; taps and keys pin it
              const kind = (event.nativeEvent as PointerEvent).pointerType
              if (kind !== 'mouse') setPicked(index)
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(':focus-visible')) setFocused(index)
            }}
            onBlur={() => setFocused(null)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <img
              src={item.src}
              alt={item.alt}
              draggable={false}
              style={item.objectPosition ? { objectPosition: item.objectPosition } : undefined}
            />
            {labels && item.title && (
              <span className="acc-title" aria-hidden="true">
                {item.title}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}
